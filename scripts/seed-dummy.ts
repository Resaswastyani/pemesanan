/**
 * Data pesanan dummy sejak 1 Januari tahun lalu sampai jam ini (WIB), untuk mencoba dashboard & laporan.
 * Semua kode pesanan dummy diawali "DMY-" sehingga mudah dikenali dan dihapus.
 *
 *   npm run db:dummy          isi ulang data dummy (data dummy lama dihapus dulu)
 *   npm run db:dummy:clear    hapus semua data dummy, pesanan asli tidak tersentuh
 */
import { config } from "dotenv";
import { Pool } from "pg";
import { resolveTemp, type Temp, type TempOption } from "../src/lib/temp";

config({ path: ".env.local" });
const url = new URL(process.env.DATABASE_URL!);
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");
const pool = new Pool({ connectionString: url.toString(), ssl: true });

const PREFIX = "DMY-";

// PRNG dengan seed tetap: menjalankan ulang menghasilkan data yang sama
let seed = 20250101;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)];
const chance = (p: number) => rand() < p;
function weighted<T>(items: T[], w: (x: T) => number) {
  const ws = items.map(w);
  let r = rand() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) if ((r -= ws[i]) <= 0) return items[i];
  return items[items.length - 1];
}

const NAMES = [
  "Andi", "Budi", "Citra", "Dewi", "Eka", "Fajar", "Gita", "Hana", "Indra", "Joko", "Kirana", "Laras", "Maya", "Nadia",
  "Oki", "Putri", "Raka", "Sari", "Tono", "Udin", "Vina", "Wulan", "Yoga", "Zahra", "Rizky", "Dimas", "Ayu", "Bayu",
  "Intan", "Reza", "Nisa", "Arif", "Tiara", "Galih", "Salsa", "Bima", "Anisa", "Kevin", "Melati", "Rangga", "Dinda",
  "Farhan", "Aulia", "Yusuf", "Nabila", "Ilham", "Rani", "Teguh", "Siska", "Agus",
];
const DRINK_NOTES = ["less sugar", "no sugar", "less ice", "extra shot", "oat milk", "pisah gula"];
const FOOD_NOTES = ["pedas", "tidak pedas", "tanpa bawang", "saus dipisah", "telur matang"];

// pola keramaian
const HOURS: [number, number][] = [
  [7, 3], [8, 7], [9, 6], [10, 5], [11, 6], [12, 8], [13, 7], [14, 5], [15, 6], [16, 8], [17, 8], [18, 7], [19, 8], [20, 6], [21, 3],
];
const WEEKDAY = [1.3, 0.85, 0.85, 0.9, 0.95, 1.1, 1.35]; // Minggu..Sabtu
const MONTH = [0.9, 0.92, 0.95, 1, 1, 1.08, 1.1, 1, 0.97, 1, 1.03, 1.15];
const CATEGORY_WEIGHT: Record<string, number> = {
  "signature-aren": 3, "espresso-bar": 2, frappe: 1.4, "non-kopi": 1.3, teh: 1.3, makanan: 1.2, snack: 1.2, dessert: 1,
};
const ITEM_COUNT = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 4, 5];

type P = { id: number; name: string; price: number; kind: "drink" | "food"; temps: TempOption; visual: { cup?: "iced" | "hot" }; cat: string; slug: string };

const pad = (n: number) => String(n).padStart(2, "0");
const ymdOf = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

async function main() {
  const clear = process.argv.includes("--clear");
  const del = await pool.query(`DELETE FROM orders WHERE code LIKE '${PREFIX}%'`);
  if (del.rowCount) console.log(`✓ ${del.rowCount} pesanan dummy lama dihapus`);
  if (clear) return;

  const { rows: products } = await pool.query<P>(
    `SELECT p.id, p.name, p.price, p.kind, p.temps, p.visual, c.slug AS cat, p.slug
     FROM products p JOIN categories c ON c.id = p.category_id WHERE p.available`
  );
  const { rows: tables } = await pool.query<{ id: number }>("SELECT id FROM dining_tables WHERE active");
  const { rows: staff } = await pool.query<{ id: number; role: string }>("SELECT id, role FROM users WHERE active AND role IN ('kasir','manager')");
  const pricingRow = await pool.query<{ value: { tax_rate: number; service_rate: number } }>("SELECT value FROM settings WHERE key='pricing'");
  const pricing = pricingRow.rows[0]?.value ?? { tax_rate: 10, service_rate: 0 };
  if (!products.length) throw new Error("Belum ada menu. Jalankan npm run db:setup dulu.");
  const cashiers = staff.length ? staff : [{ id: 0, role: "kasir" }];
  const cashierWeight = (u: { role: string }) => (u.role === "kasir" ? 4 : 1);

  // rentang waktu dalam WIB: 1 Januari tahun lalu sampai jam sekarang
  const nowWib = new Date(Date.now() + 7 * 3600_000);
  const start = new Date(Date.UTC(nowWib.getUTCFullYear() - 1, 0, 1));
  const end = new Date(Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate()));
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400_000);

  type O = {
    code: string; table_id: number | null; customer_name: string; customer_email: string | null; order_type: string; source: string;
    payment_method: string; payment_status: string; status: string; subtotal: number; tax: number; service: number; total: number;
    cash_received: number | null; cashier_id: number | null; email_status: string; paid_at: string | null; created_at: string;
    items: { product_id: number; name: string; price: number; qty: number; note: string; temp: Temp | null }[];
  };
  const orders: O[] = [];
  const codes = new Set<string>();

  for (let day = 0; day <= totalDays; day++) {
    const d = new Date(start.getTime() + day * 86400_000);
    const ymd = ymdOf(d);
    const isToday = day === totalDays;
    const growth = 0.75 + 0.5 * (day / totalDays);
    const n = Math.round(32 * growth * WEEKDAY[d.getUTCDay()] * MONTH[d.getUTCMonth()] * (0.85 + rand() * 0.3));

    for (let k = 0; k < n; k++) {
      const hour = weighted(HOURS, (h) => h[1])[0];
      if (isToday && hour >= nowWib.getUTCHours()) continue;
      const minute = Math.floor(rand() * 60);
      const created = `${ymd}T${pad(hour)}:${pad(minute)}:${pad(Math.floor(rand() * 60))}+07:00`;
      const meal = (hour >= 11 && hour <= 13) || (hour >= 18 && hour <= 20);
      const morning = hour <= 10;

      // isi pesanan
      const lines = new Map<string, O["items"][number]>();
      const count = pick(ITEM_COUNT);
      for (let i = 0; i < count; i++) {
        const p = weighted(products, (x) => {
          let w = CATEGORY_WEIGHT[x.cat] ?? 1;
          if (x.slug === "kopi-susu-azy") w *= 3;
          if (x.cat === "makanan") w *= meal ? 2.5 : 0.4;
          if (x.cat === "dessert" && hour >= 14 && hour <= 17) w *= 1.8;
          return w;
        });
        const hotChance = p.visual?.cup === "hot" ? 0.7 : morning ? 0.4 : 0.22;
        const temp = resolveTemp(p, chance(hotChance) ? "hot" : "ice");
        const key = `${p.id}:${temp ?? ""}`;
        const ex = lines.get(key);
        if (ex) ex.qty += 1;
        else {
          let note = "";
          if (chance(0.08)) note = p.kind === "food" ? pick(FOOD_NOTES) : pick(temp === "hot" ? DRINK_NOTES.filter((x) => x !== "less ice") : DRINK_NOTES);
          lines.set(key, { product_id: p.id, name: p.name, price: p.price, qty: chance(0.12) ? 2 : 1, note, temp });
        }
      }
      const items = [...lines.values()];
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const service = Math.round((subtotal * pricing.service_rate) / 100);
      const tax = Math.round(((subtotal + service) * pricing.tax_rate) / 100);
      const total = subtotal + service + tax;

      const source = chance(0.55) ? "qr" : "pos";
      const method = source === "qr" ? (chance(0.6) ? "online" : "cash") : chance(0.45) ? "online" : "cash";
      const takeAway = chance(0.3);
      const cancelled = chance(0.015);
      const name = pick(NAMES);
      const email = source === "qr" && method === "online" ? `${name.toLowerCase()}${Math.floor(rand() * 900 + 100)}@example.com` : null;
      const paidAt = new Date(new Date(created).getTime() + (2 + Math.floor(rand() * 9)) * 60_000).toISOString();
      const roundUp = [5000, 10000, 20000, 50000, 100000].map((s) => Math.ceil(total / s) * s);

      let code = "";
      do code = `${PREFIX}${ymd.slice(2).replace(/-/g, "")}-${Math.floor(rand() * 0xffff).toString(16).toUpperCase().padStart(4, "0")}`;
      while (codes.has(code));
      codes.add(code);

      orders.push({
        code,
        table_id: takeAway || !tables.length ? null : pick(tables).id,
        customer_name: name,
        customer_email: email,
        order_type: takeAway ? "take_away" : "dine_in",
        source,
        payment_method: method,
        payment_status: cancelled ? "unpaid" : "paid",
        status: cancelled ? "cancelled" : "completed",
        subtotal,
        tax,
        service,
        total,
        cash_received: method === "cash" && !cancelled ? pick(roundUp) : null,
        cashier_id: method === "cash" || source === "pos" ? weighted(cashiers, cashierWeight).id || null : null,
        email_status: email && !cancelled ? "sent" : "none",
        paid_at: cancelled ? null : paidAt,
        created_at: created,
        items,
      });
    }
  }

  // simpan per batch
  const BATCH = 1000;
  let itemCount = 0;
  for (let b = 0; b < orders.length; b += BATCH) {
    const chunk = orders.slice(b, b + BATCH);
    const col = <K extends keyof O>(k: K) => chunk.map((o) => o[k]);
    const { rows } = await pool.query<{ id: number; code: string }>(
      `INSERT INTO orders (code, table_id, customer_name, customer_email, order_type, source, payment_method, payment_status, status,
         subtotal, tax, service, total, cash_received, cashier_id, email_status, paid_at, created_at)
       SELECT * FROM unnest($1::text[], $2::int[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[], $9::text[],
         $10::int[], $11::int[], $12::int[], $13::int[], $14::int[], $15::int[], $16::text[], $17::timestamptz[], $18::timestamptz[])
       RETURNING id, code`,
      [
        col("code"), col("table_id"), col("customer_name"), col("customer_email"), col("order_type"), col("source"), col("payment_method"),
        col("payment_status"), col("status"), col("subtotal"), col("tax"), col("service"), col("total"), col("cash_received"),
        col("cashier_id"), col("email_status"), col("paid_at"), col("created_at"),
      ]
    );
    const idOf = new Map(rows.map((r) => [r.code, r.id]));
    const items = chunk.flatMap((o) => o.items.map((i) => ({ ...i, order_id: idOf.get(o.code)! })));
    itemCount += items.length;
    await pool.query(
      `INSERT INTO order_items (order_id, product_id, name, price, qty, note, temp)
       SELECT * FROM unnest($1::int[], $2::int[], $3::text[], $4::int[], $5::int[], $6::text[], $7::text[])`,
      [
        items.map((i) => i.order_id), items.map((i) => i.product_id), items.map((i) => i.name), items.map((i) => i.price),
        items.map((i) => i.qty), items.map((i) => i.note), items.map((i) => i.temp),
      ]
    );
    process.stdout.write(`\r  ${Math.min(b + BATCH, orders.length)}/${orders.length} pesanan`);
  }
  const revenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  console.log(`\n✓ ${orders.length} pesanan dummy (${itemCount} item) dari ${ymdOf(start)} sampai hari ini`);
  console.log(`  Total pendapatan dummy: Rp${revenue.toLocaleString("id-ID")}`);
  console.log(`  Hapus kapan saja: npm run db:dummy:clear`);
}

main()
  .catch((e) => {
    console.error("✗", e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
