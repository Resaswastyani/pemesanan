import Link from "next/link";
import { requirePage } from "@/lib/auth";
import { summary, dailyRevenue, topProducts, byCashier, transactions } from "@/lib/reports";
import { getStore } from "@/lib/data";
import ReportActions from "@/components/admin/ReportActions";
import type { ReportData } from "@/lib/report-types";
import { rupiah } from "@/lib/format";
import { RevenueBars, HBars, MethodSplit } from "@/components/admin/Charts";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporan" };

const RANGES = [
  { d: 1, t: "Hari ini" },
  { d: 7, t: "7 hari" },
  { d: 30, t: "30 hari" },
  { d: 90, t: "90 hari" },
];

export default async function LaporanPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const session = await requirePage("reports");
  const sp = await searchParams;
  const days = RANGES.some((r) => r.d === Number(sp.d)) ? Number(sp.d) : 7;
  const chartDays = Math.max(days, 7);
  const [s, daily, top, cashiers, trx, store, reportDaily] = await Promise.all([
    summary(days),
    dailyRevenue(chartDays),
    topProducts(days, 50),
    byCashier(days),
    transactions(days),
    getStore(),
    days === chartDays ? null : dailyRevenue(days),
  ]);
  const avg = s.paid_orders ? Math.round(s.revenue / s.paid_orders) : 0;

  // periode dalam WIB
  const end = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const startD = new Date(end + "T00:00:00Z");
  startD.setUTCDate(startD.getUTCDate() - (days - 1));
  const report: ReportData = {
    store: { name: store.name, address: store.address, phone: store.phone },
    period: {
      days,
      label: RANGES.find((r) => r.d === days)!.t,
      start: startD.toISOString().slice(0, 10),
      end,
      printedAt: new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      printedBy: session.name,
    },
    summary: { revenue: s.revenue, paid_orders: s.paid_orders, avg, items: s.items, cash: s.cash, online: s.online, subtotal: s.subtotal, tax: s.tax, service: s.service, unpaid: s.unpaid },
    daily: reportDaily ?? daily,
    top,
    cashiers,
    transactions: trx,
  };
  return (
    <div>
      <PageHeader title="Laporan" subtitle="Penjualan lunas, zona WIB">
        <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white p-1">
          {RANGES.map((r) => (
            <Link key={r.d} href={`?d=${r.d}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${r.d === days ? "bg-espresso text-cream" : "text-muted"}`}>
              {r.t}
            </Link>
          ))}
        </div>
        <ReportActions data={report} />
        </div>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ["Pendapatan", rupiah(s.revenue)],
          ["Transaksi lunas", String(s.paid_orders)],
          ["Rata-rata / transaksi", rupiah(avg)],
          ["Item terjual", String(s.items)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-white p-5">
            <div className="label text-muted">{k}</div>
            <div className="font-display mt-1 text-2xl font-black sm:text-3xl">{v}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="font-display mb-4 text-xl font-bold">Pendapatan harian · {chartDays} hari</h2>
        <RevenueBars
          data={daily.map((d) => ({
            label: new Date(d.day + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
            full: new Date(d.day + "T00:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }),
            value: d.revenue,
            orders: d.orders,
          }))}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-display mb-4 text-xl font-bold">Metode pembayaran</h2>
          <MethodSplit cash={s.cash} online={s.online} />
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-display mb-4 text-xl font-bold">Menu terlaris</h2>
          <HBars data={top.slice(0, 8).map((t) => ({ label: t.name, value: t.qty, sub: rupiah(t.revenue) }))} unit="terjual" />
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-display mb-4 text-xl font-bold">Per kasir</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="label text-left text-muted">
                <th className="pb-2 font-normal">Kasir</th>
                <th className="pb-2 text-right font-normal">Trx</th>
                <th className="pb-2 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cashiers.map((c) => (
                <tr key={c.name}>
                  <td className="py-2">{c.name}</td>
                  <td className="py-2 text-right font-mono text-xs">{c.orders}</td>
                  <td className="py-2 text-right font-mono text-xs">{rupiah(c.revenue)}</td>
                </tr>
              ))}
              {!cashiers.length && (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-muted">Belum ada data</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <details className="mt-6 rounded-2xl border border-line bg-white p-5">
        <summary className="cursor-pointer font-semibold">Tabel data harian</summary>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="label text-left text-muted"><th className="pb-2 font-normal">Tanggal</th><th className="pb-2 text-right font-normal">Transaksi</th><th className="pb-2 text-right font-normal">Pendapatan</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[...daily].reverse().map((d) => (
              <tr key={d.day}><td className="py-1.5">{d.day}</td><td className="py-1.5 text-right font-mono text-xs">{d.orders}</td><td className="py-1.5 text-right font-mono text-xs">{rupiah(d.revenue)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
