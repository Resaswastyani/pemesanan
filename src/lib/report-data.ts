import "server-only";
import { getStore } from "./data";
import { byCashier, dailyRevenue, summary, topProducts, transactions } from "./reports";
import { rangeLabel, type ReportData } from "./report-types";

/** Data lengkap laporan untuk pratinjau, cetak, Excel & PDF. Diambil saat dibutuhkan saja. */
export async function buildReport(days: number, printedBy: string): Promise<ReportData> {
  const [s, daily, top, cashiers, trx, store] = await Promise.all([
    summary(days),
    dailyRevenue(days),
    topProducts(days, 50),
    byCashier(days),
    transactions(days),
    getStore(),
  ]);
  const end = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const start = new Date(end + "T00:00:00Z");
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return {
    store: { name: store.name, address: store.address, phone: store.phone },
    period: {
      days,
      label: rangeLabel(days),
      start: start.toISOString().slice(0, 10),
      end,
      printedAt: new Date().toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      printedBy,
    },
    summary: {
      revenue: s.revenue,
      paid_orders: s.paid_orders,
      avg: s.paid_orders ? Math.round(s.revenue / s.paid_orders) : 0,
      items: s.items,
      cash: s.cash,
      online: s.online,
      subtotal: s.subtotal,
      tax: s.tax,
      service: s.service,
      unpaid: s.unpaid,
    },
    daily,
    top,
    cashiers,
    transactions: trx,
  };
}
