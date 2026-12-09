import { rupiah } from "@/lib/format";
import { DOC_TRX_LIMIT, periodText, revenueRows, type ReportData } from "@/lib/report-types";

const th = "border-b-2 border-espresso px-2 py-1.5 text-left text-[10px] font-bold uppercase tracking-wider";
const td = "border-b border-line px-2 py-1.5";
const num = "text-right font-mono tabular-nums";

/** Laporan versi dokumen A4: dipakai untuk pratinjau dan dicetak apa adanya. */
export default function ReportDocument({ data }: { data: ReportData }) {
  const revenue = revenueRows(data);
  const trx = data.transactions.slice(0, DOC_TRX_LIMIT);
  const { store, period, summary: s } = data;
  const share = (v: number) => (s.revenue ? Math.round((v / s.revenue) * 100) : 0);
  return (
    <article className="report-doc mx-auto w-full max-w-[210mm] bg-white px-[12mm] py-[12mm] text-[11px] leading-snug text-espresso">
      <header className="flex items-start justify-between gap-6 border-b-2 border-caramel pb-4">
        <div>
          <div className="font-display text-2xl font-black leading-none">
            <span className="italic text-caramel">azy</span>coffee
          </div>
          <div className="mt-1 text-muted">{store.address}</div>
          {store.phone && <div className="text-muted">{store.phone}</div>}
        </div>
        <div className="text-right">
          <div className="font-display text-xl font-black">Laporan Penjualan</div>
          <div className="mt-0.5 font-semibold">{periodText(period)}</div>
          <div className="text-muted">
            Dicetak {period.printedAt} oleh {period.printedBy}
          </div>
        </div>
      </header>

      <section className="mt-5 grid grid-cols-4 gap-2">
        {[
          ["Pendapatan", rupiah(s.revenue)],
          ["Transaksi lunas", s.paid_orders.toLocaleString("id-ID")],
          ["Rata-rata / transaksi", rupiah(s.avg)],
          ["Item terjual", s.items.toLocaleString("id-ID")],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line px-3 py-2.5">
            <div className="text-[9px] font-bold uppercase tracking-wider text-muted">{k}</div>
            <div className="font-display mt-0.5 text-base font-black">{v}</div>
          </div>
        ))}
      </section>

      <section className="mt-5 grid grid-cols-2 gap-6">
        <div>
          <h3 className="font-display mb-1.5 text-sm font-bold">Rincian pendapatan</h3>
          <table className="w-full">
            <tbody>
              <tr><td className={td}>Subtotal penjualan</td><td className={`${td} ${num}`}>{rupiah(s.subtotal)}</td></tr>
              <tr><td className={td}>Service</td><td className={`${td} ${num}`}>{rupiah(s.service)}</td></tr>
              <tr><td className={td}>Pajak</td><td className={`${td} ${num}`}>{rupiah(s.tax)}</td></tr>
              <tr className="font-bold"><td className="px-2 py-1.5">Total</td><td className={`px-2 py-1.5 ${num}`}>{rupiah(s.revenue)}</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h3 className="font-display mb-1.5 text-sm font-bold">Metode pembayaran</h3>
          <table className="w-full">
            <tbody>
              <tr><td className={td}>Tunai</td><td className={`${td} ${num}`}>{share(s.cash)}%</td><td className={`${td} ${num}`}>{rupiah(s.cash)}</td></tr>
              <tr><td className={td}>QRIS / online</td><td className={`${td} ${num}`}>{share(s.online)}%</td><td className={`${td} ${num}`}>{rupiah(s.online)}</td></tr>
              <tr><td className="px-2 py-1.5 text-muted">Belum dibayar</td><td colSpan={2} className={`px-2 py-1.5 ${num} text-muted`}>{s.unpaid} pesanan</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-5 grid grid-cols-2 gap-6">
        <div>
          <h3 className="font-display mb-1.5 text-sm font-bold">Menu terlaris</h3>
          <table className="w-full">
            <thead><tr><th className={th}>Menu</th><th className={`${th} text-right`}>Qty</th><th className={`${th} text-right`}>Omzet</th></tr></thead>
            <tbody>
              {data.top.slice(0, 12).map((t) => (
                <tr key={t.name}><td className={td}>{t.name}</td><td className={`${td} ${num}`}>{t.qty}</td><td className={`${td} ${num}`}>{rupiah(t.revenue)}</td></tr>
              ))}
              {!data.top.length && <tr><td colSpan={3} className={`${td} text-center text-muted`}>Belum ada data</td></tr>}
            </tbody>
          </table>
        </div>
        <div>
          <h3 className="font-display mb-1.5 text-sm font-bold">Per kasir</h3>
          <table className="w-full">
            <thead><tr><th className={th}>Kasir</th><th className={`${th} text-right`}>Trx</th><th className={`${th} text-right`}>Total</th></tr></thead>
            <tbody>
              {data.cashiers.map((c) => (
                <tr key={c.name}><td className={td}>{c.name}</td><td className={`${td} ${num}`}>{c.orders}</td><td className={`${td} ${num}`}>{rupiah(c.revenue)}</td></tr>
              ))}
              {!data.cashiers.length && <tr><td colSpan={3} className={`${td} text-center text-muted`}>Belum ada data</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-5 break-inside-avoid">
        <h3 className="font-display mb-1.5 text-sm font-bold">Pendapatan {revenue.unit}</h3>
        <table className="w-full">
          <thead><tr><th className={th}>{revenue.unit === "bulanan" ? "Bulan" : "Tanggal"}</th><th className={`${th} text-right`}>Transaksi</th><th className={`${th} text-right`}>Pendapatan</th></tr></thead>
          <tbody>
            {revenue.rows.map((d) => (
              <tr key={d.key}><td className={td}>{d.label}</td><td className={`${td} ${num}`}>{d.orders}</td><td className={`${td} ${num}`}>{rupiah(d.revenue)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-5">
        <h3 className="font-display mb-1.5 text-sm font-bold">Daftar transaksi ({data.transactions.length.toLocaleString("id-ID")})</h3>
        {trx.length < data.transactions.length && (
          <p className="mb-1.5 text-[10px] text-muted">
            Menampilkan {trx.length} transaksi terbaru. Daftar lengkap ada di file Excel.
          </p>
        )}
        <table className="w-full text-[10px]">
          <thead>
            <tr>
              <th className={th}>Waktu</th><th className={th}>Kode</th><th className={th}>Meja</th><th className={th}>Pelanggan</th><th className={th}>Metode</th><th className={th}>Kasir</th><th className={`${th} text-right`}>Item</th><th className={`${th} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {trx.map((t) => (
              <tr key={t.code} className="break-inside-avoid">
                <td className={td}>{t.created_at}</td>
                <td className={`${td} font-mono`}>{t.code}</td>
                <td className={td}>{t.table_number ? `Meja ${t.table_number}` : "Take away"}</td>
                <td className={td}>{t.customer_name || "-"}</td>
                <td className={td}>{t.payment_method === "cash" ? "Tunai" : "Online"}</td>
                <td className={td}>{t.cashier || "Mandiri"}</td>
                <td className={`${td} ${num}`}>{t.items}</td>
                <td className={`${td} ${num}`}>{rupiah(t.total)}</td>
              </tr>
            ))}
            {!data.transactions.length && <tr><td colSpan={8} className={`${td} text-center text-muted`}>Belum ada transaksi lunas pada periode ini</td></tr>}
          </tbody>
        </table>
      </section>

      <footer className="mt-8 grid grid-cols-2 gap-10 text-center text-muted">
        <div>
          <div>Dibuat oleh</div>
          <div className="mt-14 border-t border-line pt-1">{period.printedBy}</div>
        </div>
        <div>
          <div>Diperiksa oleh</div>
          <div className="mt-14 border-t border-line pt-1">Owner / Manager</div>
        </div>
      </footer>
    </article>
  );
}
