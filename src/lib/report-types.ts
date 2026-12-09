/** Data laporan yang dikirim ke klien untuk pratinjau, cetak, Excel & PDF. */
export type ReportData = {
  store: { name: string; address: string; phone: string };
  period: { days: number; label: string; start: string; end: string; printedAt: string; printedBy: string };
  summary: {
    revenue: number;
    paid_orders: number;
    avg: number;
    items: number;
    cash: number;
    online: number;
    subtotal: number;
    tax: number;
    service: number;
    unpaid: number;
  };
  daily: { day: string; orders: number; revenue: number }[];
  top: { name: string; qty: number; revenue: number }[];
  cashiers: { name: string; orders: number; revenue: number }[];
  transactions: {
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
  }[];
};

export const REPORT_RANGES = [
  { d: 1, t: "Hari ini" },
  { d: 7, t: "7 hari" },
  { d: 30, t: "30 hari" },
  { d: 90, t: "90 hari" },
  { d: 365, t: "1 tahun" },
] as const;
export const rangeDays = (v: unknown) => (REPORT_RANGES.some((r) => r.d === Number(v)) ? Number(v) : 7);
export const rangeLabel = (d: number) => REPORT_RANGES.find((r) => r.d === d)?.t ?? `${d} hari`;

/** Batas baris transaksi di pratinjau/cetak & PDF; Excel selalu berisi semuanya. */
export const DOC_TRX_LIMIT = 300;
export const PDF_TRX_LIMIT = 500;

export const fmtDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T00:00:00" : iso.replace(" ", "T")).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export const periodText = (p: ReportData["period"]) => (p.start === p.end ? fmtDate(p.start) : `${fmtDate(p.start)} sampai ${fmtDate(p.end)}`);

/** Baris pendapatan per hari, atau per bulan bila periode lebih dari 90 hari. */
export function revenueRows(d: ReportData) {
  if (d.period.days <= 90)
    return { unit: "harian" as const, rows: d.daily.map((r) => ({ key: r.day, label: fmtDate(r.day), orders: r.orders, revenue: r.revenue })) };
  const m = new Map<string, { key: string; label: string; orders: number; revenue: number }>();
  for (const r of d.daily) {
    const ym = r.day.slice(0, 7);
    const x = m.get(ym) ?? { key: ym, label: new Date(ym + "-01T00:00:00").toLocaleDateString("id-ID", { month: "long", year: "numeric" }), orders: 0, revenue: 0 };
    x.orders += r.orders;
    x.revenue += r.revenue;
    m.set(ym, x);
  }
  return { unit: "bulanan" as const, rows: [...m.values()] };
}

export const fileBase = (p: ReportData["period"]) => `Laporan-AzyCoffee_${p.start}_${p.end}`;
