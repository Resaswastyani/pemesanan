import "server-only";
import { randomBytes } from "crypto";
import { pool, q, one } from "./db";
import { getPricing } from "./data";
import { resolveTemp } from "./temp";
import type { CartLine, Order, OrderItem, Product } from "./types";

const ORDER_SELECT = `
  SELECT o.*, t.number AS table_number, u.name AS cashier_name
  FROM orders o
  LEFT JOIN dining_tables t ON t.id = o.table_id
  LEFT JOIN users u ON u.id = o.cashier_id`;

function makeCode() {
  const d = new Date(Date.now() + 7 * 3600_000); // WIB
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, "");
  const rand = randomBytes(3).toString("hex").toUpperCase().slice(0, 4);
  return `AZY-${ymd}-${rand}`;
}

export type CreateOrderInput = {
  items: CartLine[];
  customerName: string;
  customerEmail?: string | null;
  tableId?: number | null;
  orderType?: "dine_in" | "take_away";
  paymentMethod: "cash" | "online";
  note?: string;
  source: "qr" | "pos";
  cashierId?: number | null;
  /** POS: langsung lunas saat dibuat */
  paidNow?: boolean;
  cashReceived?: number | null;
};

export async function createOrder(input: CreateOrderInput) {
  const lines = (input.items || []).filter((l) => l && Number(l.qty) > 0);
  if (!lines.length) throw new Error("Keranjang masih kosong");
  if (!input.customerName?.trim()) throw new Error("Nama pemesan wajib diisi");
  if (input.paymentMethod === "online" && !input.customerEmail?.trim())
    throw new Error("Email wajib diisi untuk pembayaran online (struk dikirim via email)");
  if (input.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customerEmail.trim()))
    throw new Error("Format email tidak valid");

  const ids = [...new Set(lines.map((l) => Number(l.productId)))];
  const products = await q<{ id: number; name: string; price: number; available: boolean } & Pick<Product, "kind" | "temps" | "visual">>(
    "SELECT id, name, price, available, kind, temps, visual FROM products WHERE id = ANY($1::int[])",
    [ids]
  );
  const byId = new Map(products.map((p) => [p.id, p]));

  const items = lines.map((l) => {
    const p = byId.get(Number(l.productId));
    if (!p || !p.available) throw new Error("Ada menu yang sedang tidak tersedia");
    const qty = Math.min(50, Math.max(1, Math.floor(Number(l.qty))));
    const temp = resolveTemp(p, l.temp);
    return { productId: p.id, name: p.name, price: p.price, qty, note: (l.note || "").slice(0, 140), temp };
  });

  const pricing = await getPricing();
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const service = Math.round((subtotal * pricing.service_rate) / 100);
  const tax = Math.round(((subtotal + service) * pricing.tax_rate) / 100);
  const total = subtotal + service + tax;

  if (input.paidNow && input.paymentMethod === "cash" && input.cashReceived != null && input.cashReceived < total)
    throw new Error("Uang diterima kurang dari total");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let code = makeCode();
    for (let i = 0; i < 5; i++) {
      const exists = await client.query("SELECT 1 FROM orders WHERE code=$1", [code]);
      if (!exists.rowCount) break;
      code = makeCode();
    }
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO orders (code, table_id, customer_name, customer_email, order_type, source, payment_method,
         payment_status, status, subtotal, tax, service, total, cash_received, note, cashier_id, paid_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
      [
        code,
        input.tableId || null,
        input.customerName.trim().slice(0, 60),
        input.customerEmail?.trim() || null,
        input.orderType === "take_away" ? "take_away" : "dine_in",
        input.source,
        input.paymentMethod,
        input.paidNow ? "paid" : "unpaid",
        input.paidNow ? "preparing" : "pending",
        subtotal,
        tax,
        service,
        total,
        input.cashReceived ?? null,
        (input.note || "").slice(0, 240),
        input.cashierId || null,
        input.paidNow ? new Date() : null,
      ]
    );
    const orderId = rows[0].id;
    for (const it of items) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, name, price, qty, note, temp) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [orderId, it.productId, it.name, it.price, it.qty, it.note, it.temp]
      );
    }
    await client.query("COMMIT");
    return code;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

async function attachItems(orders: Omit<Order, "items">[]): Promise<Order[]> {
  if (!orders.length) return [];
  const items = await q<OrderItem & { order_id: number }>(
    "SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id",
    [orders.map((o) => o.id)]
  );
  return orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));
}

export async function getOrder(code: string) {
  const o = await one<Omit<Order, "items">>(`${ORDER_SELECT} WHERE o.code=$1`, [code]);
  if (!o) return null;
  return (await attachItems([o]))[0];
}

export async function listOrders(opts: { status?: string; date?: string; search?: string; limit?: number } = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.status && opts.status !== "all") {
    if (opts.status === "active") where.push(`o.status IN ('pending','preparing','ready')`);
    else if (opts.status === "unpaid") where.push(`o.payment_status='unpaid' AND o.status<>'cancelled'`);
    else {
      params.push(opts.status);
      where.push(`o.status=$${params.length}`);
    }
  }
  if (opts.date) {
    params.push(opts.date);
    where.push(`(o.created_at AT TIME ZONE 'Asia/Jakarta')::date = $${params.length}::date`);
  }
  if (opts.search) {
    params.push(`%${opts.search}%`);
    where.push(`(o.code ILIKE $${params.length} OR o.customer_name ILIKE $${params.length})`);
  }
  params.push(opts.limit ?? 100);
  const rows = await q<Omit<Order, "items">>(
    `${ORDER_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.created_at DESC LIMIT $${params.length}`,
    params
  );
  return attachItems(rows);
}

export async function markPaid(code: string, opts: { cashierId?: number | null; cashReceived?: number | null } = {}) {
  const o = await one<{ total: number; payment_status: string; status: string }>(
    "SELECT total, payment_status, status FROM orders WHERE code=$1",
    [code]
  );
  if (!o) throw new Error("Pesanan tidak ditemukan");
  if (o.status === "cancelled") throw new Error("Pesanan sudah dibatalkan");
  if (o.payment_status === "paid") return;
  if (opts.cashReceived != null && opts.cashReceived < o.total) throw new Error("Uang diterima kurang dari total");
  await q(
    `UPDATE orders SET payment_status='paid', paid_at=NOW(),
       status = CASE WHEN status='pending' THEN 'preparing' ELSE status END,
       cashier_id = COALESCE($2, cashier_id), cash_received = COALESCE($3, cash_received)
     WHERE code=$1`,
    [code, opts.cashierId ?? null, opts.cashReceived ?? null]
  );
}

export async function setStatus(code: string, status: string) {
  const allowed = ["pending", "preparing", "ready", "completed", "cancelled"];
  if (!allowed.includes(status)) throw new Error("Status tidak valid");
  await q("UPDATE orders SET status=$2 WHERE code=$1", [code, status]);
}
