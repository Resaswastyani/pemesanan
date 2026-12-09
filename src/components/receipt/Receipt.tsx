import { Wordmark, Monogram } from "@/components/brand/Logo";
import { dateTime, rupiah, METHOD_LABEL, PAY_LABEL } from "@/lib/format";
import type { Order, StoreSettings } from "@/lib/types";
import { TEMP_LABEL } from "@/lib/temp";

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${bold ? "text-[15px] font-bold" : ""}`}>
      <span>{k}</span>
      <span className="text-right">{v}</span>
    </div>
  );
}

/** Struk gaya thermal 80mm — dipakai untuk layar, cetak, dan pratinjau. */
export default function Receipt({ order: o, store, className = "" }: { order: Order; store: StoreSettings; className?: string }) {
  const change = o.cash_received != null ? o.cash_received - o.total : null;
  return (
    <div className={`print-area relative mx-auto w-full max-w-[340px] bg-white px-6 pb-8 pt-7 font-mono text-[12px] leading-relaxed text-black shadow-[0_20px_60px_rgba(43,26,18,.18)] ${className}`}>
      {/* sobekan kertas */}
      <div
        className="absolute inset-x-0 -bottom-2 h-3 print:hidden"
        style={{ background: "radial-gradient(circle at 6px 0, transparent 6px, white 6.5px) 0 0/12px 12px repeat-x", transform: "rotate(180deg)" }}
      />
      <div className="flex flex-col items-center text-center">
        <Monogram className="h-11 w-11" />
        <Wordmark className="mt-1 text-2xl" />
        <div className="mt-1 text-[10px] uppercase tracking-[0.2em]">{store.tagline}</div>
        <div className="mt-2 text-[11px]">{store.address}</div>
        {store.phone && <div className="text-[11px]">Telp {store.phone}</div>}
      </div>

      <div className="my-3 border-t border-dashed border-black" />
      <Row k="No" v={o.code} />
      <Row k="Tanggal" v={dateTime(o.created_at)} />
      <Row k="Pelanggan" v={o.customer_name} />
      <Row k="Tipe" v={o.order_type === "take_away" ? "Take away" : `Dine in${o.table_number ? ` · Meja ${o.table_number}` : ""}`} />
      {o.cashier_name && <Row k="Kasir" v={o.cashier_name} />}
      <div className="my-3 border-t border-dashed border-black" />

      <div className="space-y-1.5">
        {o.items.map((i) => (
          <div key={i.id}>
            <div className="font-bold">
              {i.name}
              {i.temp && <span> · {TEMP_LABEL[i.temp].toUpperCase()}</span>}
            </div>
            <div className="flex justify-between">
              <span>
                {i.qty} x {rupiah(i.price)}
              </span>
              <span>{rupiah(i.qty * i.price)}</span>
            </div>
            {i.note && <div className="text-[11px] italic">* {i.note}</div>}
          </div>
        ))}
      </div>

      <div className="my-3 border-t border-dashed border-black" />
      <Row k="Subtotal" v={rupiah(o.subtotal)} />
      {o.service > 0 && <Row k="Service" v={rupiah(o.service)} />}
      <Row k="Pajak" v={rupiah(o.tax)} />
      <div className="my-1.5 border-t border-black" />
      <Row k="TOTAL" v={rupiah(o.total)} bold />
      <div className="my-1.5" />
      <Row k="Bayar" v={METHOD_LABEL[o.payment_method]} />
      {o.cash_received != null && <Row k="Tunai" v={rupiah(o.cash_received)} />}
      {change != null && change >= 0 && <Row k="Kembali" v={rupiah(change)} />}
      <Row k="Status" v={PAY_LABEL[o.payment_status].toUpperCase()} />
      {o.note && (
        <>
          <div className="my-3 border-t border-dashed border-black" />
          <div className="text-[11px]">Catatan: {o.note}</div>
        </>
      )}

      <div className="my-3 border-t border-dashed border-black" />
      {/* barcode dekoratif dari kode */}
      <div className="flex h-10 items-end justify-center gap-[1.5px]">
        {o.code.split("").flatMap((ch, i) => {
          const n = ch.charCodeAt(0);
          return [1, 2, 3].map((k) => <span key={`${i}-${k}`} className="bg-black" style={{ width: ((n * k) % 3) + 1, height: "100%" }} />);
        })}
      </div>
      <div className="mt-1 text-center text-[10px] tracking-[0.3em]">{o.code}</div>
      <div className="mt-3 text-center text-[11px]">{store.footer}</div>
      {store.instagram && <div className="text-center text-[11px]">IG {store.instagram}</div>}
    </div>
  );
}
