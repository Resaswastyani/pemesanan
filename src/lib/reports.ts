import "server-only";
import { q, one } from "./db";

const PAID = "o.payment_status='paid' AND o.status<>'cancelled'";
const LOCAL_DATE = "(o.created_at AT TIME ZONE 'Asia/Jakarta')::date";

export async function summary(days: number) {
  // days=1 → hari ini
  const where = `${LOCAL_DATE} > (NOW() AT TIME ZONE 'Asia/Jakarta')::date - $1::int`;
  const s = await one<{ revenue: number; orders: number; paid_orders: number; unpaid: number; cash: number; online: number; items: number; subtotal: number; tax: number; service: number }>(
    `SELECT
       COALESCE(SUM(o.total) FILTER (WHERE ${PAID}),0)::int AS revenue,
       COUNT(*) FILTER (WHERE o.status<>'cancelled')::int AS orders,
       COUNT(*) FILTER (WHERE ${PAID})::int AS paid_orders,
       COUNT(*) FILTER (WHERE o.payment_status='unpaid' AND o.status<>'cancelled')::int AS unpaid,
       COALESCE(SUM(o.total) FILTER (WHERE ${PAID} AND o.payment_method='cash'),0)::int AS cash,
       COALESCE(SUM(o.total) FILTER (WHERE ${PAID} AND o.payment_method='online'),0)::int AS online,
       COALESCE(SUM(o.subtotal) FILTER (WHERE ${PAID}),0)::int AS subtotal,
       COALESCE(SUM(o.tax) FILTER (WHERE ${PAID}),0)::int AS tax,
       COALESCE(SUM(o.service) FILTER (WHERE ${PAID}),0)::int AS service,
       COALESCE((SELECT SUM(i.qty) FROM order_items i JOIN orders o2 ON o2.id=i.order_id
          WHERE o2.payment_status='paid' AND o2.status<>'cancelled'
          AND (o2.created_at AT TIME ZONE 'Asia/Jakarta')::date > (NOW() AT TIME ZONE 'Asia/Jakarta')::date - $1::int),0)::int AS items
     FROM orders o WHERE ${where}`,
    [days]
  );
  return s!;
}

export async function dailyRevenue(days: number) {
  return q<{ day: string; revenue: number; orders: number }>(
    `SELECT to_char(d, 'YYYY-MM-DD') AS day,
            COALESCE(SUM(o.total) FILTER (WHERE ${PAID}),0)::int AS revenue,
            COUNT(o.id) FILTER (WHERE ${PAID})::int AS orders
     FROM generate_series((NOW() AT TIME ZONE 'Asia/Jakarta')::date - ($1::int - 1), (NOW() AT TIME ZONE 'Asia/Jakarta')::date, '1 day') d
     LEFT JOIN orders o ON ${LOCAL_DATE} = d
     GROUP BY d ORDER BY d`,
    [days]
  );
}

export async function topProducts(days: number, limit = 6) {
  return q<{ name: string; qty: number; revenue: number }>(
    `SELECT i.name, SUM(i.qty)::int AS qty, SUM(i.qty*i.price)::int AS revenue
     FROM order_items i JOIN orders o ON o.id=i.order_id
     WHERE ${PAID} AND ${LOCAL_DATE} > (NOW() AT TIME ZONE 'Asia/Jakarta')::date - $1::int
     GROUP BY i.name ORDER BY qty DESC LIMIT $2`,
    [days, limit]
  );
}

export async function byCashier(days: number) {
  return q<{ name: string; orders: number; revenue: number }>(
    `SELECT COALESCE(u.name,'Online / mandiri') AS name, COUNT(*)::int AS orders, SUM(o.total)::int AS revenue
     FROM orders o LEFT JOIN users u ON u.id=o.cashier_id
     WHERE ${PAID} AND ${LOCAL_DATE} > (NOW() AT TIME ZONE 'Asia/Jakarta')::date - $1::int
     GROUP BY 1 ORDER BY revenue DESC`,
    [days]
  );
}

export type Transaction = {
  code: string;
  created_at: string;
  table_number: number | null;
  customer_name: string | null;
  payment_method: "cash" | "online";
  cashier: string | null;
  items: number;
  subtotal: number;
  tax: number;
  service: number;
  total: number;
};

/** Daftar transaksi lunas pada periode (terbaru dulu, batas aman 50.000 baris). */
export async function transactions(days: number) {
  return q<Transaction>(
    `SELECT o.code, to_char(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') AS created_at,
            t.number AS table_number, o.customer_name, o.payment_method, u.name AS cashier,
            COALESCE(it.items, 0)::int AS items,
            o.subtotal::int AS subtotal, o.tax::int AS tax, o.service::int AS service, o.total::int AS total
     FROM orders o
     LEFT JOIN dining_tables t ON t.id=o.table_id
     LEFT JOIN users u ON u.id=o.cashier_id
     LEFT JOIN (SELECT order_id, SUM(qty) AS items FROM order_items GROUP BY order_id) it ON it.order_id=o.id
     WHERE ${PAID} AND ${LOCAL_DATE} > (NOW() AT TIME ZONE 'Asia/Jakarta')::date - $1::int
     ORDER BY o.created_at DESC LIMIT 50000`,
    [days]
  );
}
