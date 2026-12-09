"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Check, Clock, Coffee, Mail, Printer, Store, Loader2, AlertTriangle, BellRing } from "lucide-react";
import Logo from "@/components/brand/Logo";
import Receipt from "@/components/receipt/Receipt";
import { rupiah } from "@/lib/format";
import type { Order, StoreSettings } from "@/lib/types";

const STEPS = [
  { k: "placed", t: "Diterima", icon: Check },
  { k: "paid", t: "Dibayar", icon: Store },
  { k: "preparing", t: "Diracik", icon: Coffee },
  { k: "ready", t: "Siap", icon: BellRing },
];

function stepIndex(o: Order) {
  if (o.status === "ready" || o.status === "completed") return 3;
  if (o.status === "preparing") return 2;
  if (o.payment_status === "paid") return 1;
  return 0;
}

export default function OrderTracker({ initial, store, backHref, demoPayment, smtpReady }: { initial: Order; store: StoreSettings; backHref: string; demoPayment: boolean; smtpReady: boolean }) {
  const [order, setOrder] = useState(initial);
  const [qr, setQr] = useState<string>("");
  const [paying, setPaying] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string>(initial.email_status);
  const [left, setLeft] = useState(15 * 60);

  // polling status
  useEffect(() => {
    if (order.status === "completed" || order.status === "cancelled") return;
    const id = setInterval(async () => {
      const r = await fetch(`/api/orders/${order.code}`, { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        setOrder(j.order);
        setEmailStatus(j.order.email_status);
      }
    }, 5000);
    return () => clearInterval(id);
  }, [order.code, order.status]);

  const needsOnlinePay = order.payment_method === "online" && order.payment_status === "unpaid" && order.status !== "cancelled";

  useEffect(() => {
    if (!needsOnlinePay) return;
    QRCode.toDataURL(`00020101021226AZYCOFFEE|${order.code}|${order.total}|QRIS-DEMO`, { margin: 1, width: 360, color: { dark: "#2B1A12", light: "#FFFFFF" } }).then(setQr);
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [needsOnlinePay, order.code, order.total]);

  async function simulatePay() {
    setPaying(true);
    const r = await fetch(`/api/orders/${order.code}/pay-online`, { method: "POST" });
    const j = await r.json();
    setPaying(false);
    if (r.ok) {
      setOrder(j.order);
      setEmailStatus(j.order.email_status);
    } else alert(j.error);
  }

  const si = stepIndex(order);
  const cancelled = order.status === "cancelled";

  return (
    <div className="min-h-dvh bg-cream">
      <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-line bg-cream/80 px-4 py-4 backdrop-blur sm:px-8">
        <Link href={backHref} className="flex items-center gap-2 text-sm font-medium text-muted hover:text-espresso">
          <ArrowLeft size={16} /> Pesan lagi
        </Link>
        <Logo />
        <span className="label hidden text-muted sm:block">{order.code}</span>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[1fr_360px] lg:py-12">
        <section className="no-print">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="label text-muted">Halo, {order.customer_name}</div>
            <h1 className="font-display mt-1 text-4xl font-black leading-tight sm:text-5xl">
              {cancelled ? "Pesanan dibatalkan" : si === 3 ? <>Pesananmu <i className="font-medium">siap!</i></> : needsOnlinePay ? <>Selesaikan <i className="font-medium">pembayaran</i></> : order.payment_status === "unpaid" ? <>Bayar di <i className="font-medium">kasir</i></> : <>Sedang <i className="font-medium">diracik</i>…</>}
            </h1>
            <p className="mt-2 max-w-md text-muted">
              {cancelled
                ? "Silakan hubungi kasir bila ada pertanyaan."
                : order.order_type === "dine_in" && order.table_number
                  ? `Pesanan akan diantar ke meja ${order.table_number}.`
                  : "Kami akan memanggil namamu saat pesanan siap."}
            </p>
          </motion.div>

          {/* timeline */}
          {!cancelled && (
            <ol className="mt-8 grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => {
                const done = i <= si;
                return (
                  <li key={s.k} className="relative">
                    <div className="h-1.5 overflow-hidden rounded-full bg-line">
                      <motion.div className="h-full bg-espresso" initial={{ width: 0 }} animate={{ width: done ? "100%" : "0%" }} transition={{ duration: 0.8, delay: i * 0.15 }} />
                    </div>
                    <div className={`mt-3 flex items-center gap-2 text-xs font-semibold sm:text-sm ${done ? "text-espresso" : "text-muted"}`}>
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${done ? "bg-espresso text-cream" : "bg-line"}`}>
                        <s.icon size={13} />
                      </span>
                      <span className="hidden sm:inline">{s.t}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <AnimatePresence mode="wait">
            {needsOnlinePay && (
              <motion.div key="pay" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_rgba(43,26,18,.08)]">
                <div className="flex items-center justify-between bg-espresso px-6 py-4 text-cream">
                  <span className="font-bold tracking-wide">QRIS</span>
                  <span className="label flex items-center gap-1.5 opacity-80">
                    <Clock size={12} /> {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
                  </span>
                </div>
                <div className="grid gap-6 p-6 sm:grid-cols-[200px_1fr] sm:items-center">
                  <div className="mx-auto aspect-square w-48 rounded-2xl border border-line p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {qr ? <img src={qr} alt="QRIS" className="h-full w-full" /> : <div className="skeleton h-full w-full rounded-xl" />}
                  </div>
                  <div>
                    <div className="label text-muted">Total bayar</div>
                    <div className="font-display text-4xl font-black">{rupiah(order.total)}</div>
                    <p className="mt-2 text-sm text-muted">Scan dengan GoPay, OVO, DANA, ShopeePay, atau m-banking. Struk akan dikirim ke <b className="text-espresso">{order.customer_email}</b>.</p>
                    {demoPayment && (
                      <button onClick={simulatePay} disabled={paying} className="mt-4 flex items-center gap-2 rounded-full bg-espresso px-5 py-3 text-sm font-semibold text-cream disabled:opacity-60">
                        {paying ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Saya sudah bayar (simulasi)
                      </button>
                    )}
                    {demoPayment && <p className="label mt-2 text-muted/80">Mode demo — sambungkan Midtrans/Xendit untuk pembayaran asli</p>}
                  </div>
                </div>
              </motion.div>
            )}

            {order.payment_method === "cash" && order.payment_status === "unpaid" && !cancelled && (
              <motion.div key="cash" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 rounded-3xl bg-espresso p-6 text-cream sm:p-8">
                <div className="label opacity-60">Tunjukkan kode ini ke kasir</div>
                <div className="font-display mt-2 text-4xl font-black tracking-wide sm:text-5xl">{order.code.split("-").pop()}</div>
                <div className="mt-1 font-mono text-xs opacity-60">{order.code}</div>
                <div className="mt-6 flex items-baseline justify-between border-t border-white/15 pt-4">
                  <span className="opacity-70">Total dibayar di kasir</span>
                  <span className="font-display text-2xl font-black">{rupiah(order.total)}</span>
                </div>
                <p className="mt-3 text-sm opacity-70">Setelah pembayaran, kasir akan mencetak struk untukmu.</p>
              </motion.div>
            )}

            {order.payment_status === "paid" && order.payment_method === "online" && (
              <motion.div key="mail" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`mt-8 flex items-start gap-4 rounded-3xl p-6 ${emailStatus === "sent" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
                {emailStatus === "sent" ? <Mail className="mt-0.5 shrink-0" /> : <AlertTriangle className="mt-0.5 shrink-0" />}
                <div>
                  <div className="font-semibold">{emailStatus === "sent" ? "Struk terkirim ke email" : "Pembayaran berhasil"}</div>
                  <p className="text-sm opacity-80">
                    {emailStatus === "sent"
                      ? `Cek kotak masuk ${order.customer_email}. Struk juga bisa dilihat di halaman ini.`
                      : !smtpReady
                        ? "Email belum dikonfigurasi oleh toko — simpan struk di halaman ini atau minta kasir mengirim ulang."
                        : "Struk belum terkirim. Kasir dapat mengirim ulang dari dashboard."}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <aside>
          <div className="no-print mb-4 flex items-center justify-between">
            <span className="label text-muted">Struk digital</span>
            {order.payment_status === "paid" && (
              <a href={`/struk/${order.code}?print=1`} target="_blank" className="label flex items-center gap-1.5 text-espresso hover:underline">
                <Printer size={12} /> Cetak / simpan PDF
              </a>
            )}
          </div>
          <Receipt order={order} store={store} />
        </aside>
      </main>
    </div>
  );
}
