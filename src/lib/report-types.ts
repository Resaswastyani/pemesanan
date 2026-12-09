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

export const fmtDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T00:00:00" : iso.replace(" ", "T")).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export const periodText = (p: ReportData["period"]) => (p.start === p.end ? fmtDate(p.start) : `${fmtDate(p.start)} sampai ${fmtDate(p.end)}`);

export const fileBase = (p: ReportData["period"]) => `Laporan-AzyCoffee_${p.start}_${p.end}`;
