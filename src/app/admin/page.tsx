import Link from "next/link";
import { ArrowUpRight, Wallet, Receipt, Clock, Coffee } from "lucide-react";
import { requirePage } from "@/lib/auth";
import { summary, dailyRevenue, topProducts } from "@/lib/reports";
import { listOrders } from "@/lib/orders";
import { can } from "@/lib/rbac";
import { rupiah, timeOnly, STATUS_LABEL } from "@/lib/format";
import { RevenueBars, HBars } from "@/components/admin/Charts";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const s = await requirePage("dashboard");
  const { denied } = await searchParams;
  const [today, week, top, recent] = await Promise.all([summary(1), dailyRevenue(7), topProducts(7, 5), listOrders({ limit: 6 })]);
  const avg = today.paid_orders ? Math.round(today.revenue / today.paid_orders) : 0;
  const hour = new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" });
  const greet = +hour < 11 ? "Selamat pagi" : +hour < 15 ? "Selamat siang" : +hour < 19 ? "Selamat sore" : "Selamat malam";
  const stats = [
    { k: "Pendapatan hari ini", v: rupiah(today.revenue), icon: Wallet },
    { k: "Pesanan hari ini", v: String(today.orders), icon: Receipt },
    { k: "Rata-rata transaksi", v: rupiah(avg), icon: Coffee },
    { k: "Belum dibayar", v: String(today.unpaid), icon: Clock, href: "/admin/pesanan?tab=unpaid" },
  ];
  return (
    <div>
      {denied && <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Halaman tersebut tidak tersedia untuk role Anda.</div>}
      <div className="mb-8">
        <div className="label text-muted">{greet}</div>
        <h1 className="font-display text-3xl font-black sm:text-4xl">
          {s.name.split(" ")[0]}, <i className="font-medium">siap seduh?</i>
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((st) => {
          const body = (
            <div className="@container group relative h-full rounded-2xl border border-line bg-white p-5 transition hover:shadow-[0_10px_30px_rgba(43,26,18,.06)]">
              <st.icon size={18} className="text-muted" />
              <div className="label mt-4 text-muted">{st.k}</div>
              <div className="font-display mt-1 whitespace-nowrap text-[clamp(1.1rem,10.5cqw,1.875rem)] font-black">{st.v}</div>
              {st.href && <ArrowUpRight size={16} className="absolute right-4 top-4 text-muted transition group-hover:text-espresso" />}
            </div>
          );
          return st.href ? (
            <Link key={st.k} href={st.href}>
              {body}
            </Link>
          ) : (
            <div key={st.k}>{body}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold">Pendapatan 7 hari</h2>
            {can(s.role, "reports") && (
              <Link href="/admin/laporan" className="label text-muted hover:text-espresso">
                Laporan lengkap →
              </Link>
            )}
          </div>
          <RevenueBars
            data={week.map((d) => ({
              label: new Date(d.day + "T00:00:00").toLocaleDateString("id-ID", { weekday: "short" }),
              full: new Date(d.day + "T00:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" }),
              value: d.revenue,
              orders: d.orders,
            }))}
          />
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-display mb-4 text-xl font-bold">Terlaris minggu ini</h2>
          <HBars data={top.map((t) => ({ label: t.name, value: t.qty, sub: rupiah(t.revenue) }))} unit="terjual" />
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-white p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold">Pesanan terbaru</h2>
          <Link href="/admin/pesanan" className="label text-muted hover:text-espresso">
            Semua pesanan →
          </Link>
        </div>
        {!recent.length && <div className="py-8 text-center text-sm text-muted">Belum ada pesanan.</div>}
        <div className="divide-y divide-line">
          {recent.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="font-mono text-xs font-bold">{o.code}</span>
              <span className="font-medium">{o.customer_name}</span>
              <span className="text-muted">{o.table_number ? `Meja ${o.table_number}` : "Take away"}</span>
              <span className="text-muted">· {timeOnly(o.created_at)}</span>
              <span className="ml-auto flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${o.payment_status === "paid" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
                  {o.payment_status === "paid" ? "Lunas" : "Belum bayar"}
                </span>
                <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold">{STATUS_LABEL[o.status]}</span>
                <span className="font-mono text-xs font-bold">{rupiah(o.total)}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
