"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Printer, Mail, Banknote, ChevronRight, X, Search, RefreshCw, BellRing, QrCode, Store } from "lucide-react";
import { Badge, Btn, Modal, PageHeader, api, inputCls } from "@/components/admin/ui";
import { rupiah, timeOnly, STATUS_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";
import { TempBadge } from "@/components/TempPicker";

const TABS = [
  { k: "active", t: "Aktif" },
  { k: "unpaid", t: "Belum bayar" },
  { k: "completed", t: "Selesai" },
  { k: "all", t: "Semua" },
];
const NEXT: Record<string, { s: string; t: string } | undefined> = {
  pending: { s: "preparing", t: "Proses" },
  preparing: { s: "ready", t: "Siap saji" },
  ready: { s: "completed", t: "Selesai" },
};
const STATUS_TONE = { pending: "amber", preparing: "blue", ready: "green", completed: "neutral", cancelled: "red" } as const;

export default function OrdersBoard({ initial, initialTab, smtpReady }: { initial: Order[]; initialTab: string; smtpReady: boolean }) {
  const [tab, setTab] = useState(initialTab);
  const [orders, setOrders] = useState(initial);
  const [term, setTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState<Order | null>(null);
  const [cash, setCash] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const known = useRef(new Set(initial.map((o) => o.code)));
  // nomor permintaan terakhir: jawaban dari permintaan lama (tab/pencarian sebelumnya) diabaikan
  const latest = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const id = ++latest.current;
      if (!silent) setLoading(true);
      try {
        const { orders: list } = await api<{ orders: Order[] }>(`/api/orders?status=${tab}${term ? `&q=${encodeURIComponent(term)}` : ""}`);
        if (id !== latest.current) return;
        const added = list.filter((o) => !known.current.has(o.code)).map((o) => o.code);
        list.forEach((o) => known.current.add(o.code));
        if (added.length && silent) {
          setFresh((f) => new Set([...f, ...added]));
          setMsg(`${added.length} pesanan baru masuk`);
          setTimeout(() => setMsg(null), 3000);
        }
        setOrders(list);
      } catch (e) {
        if (id === latest.current) setMsg((e as Error).message);
      } finally {
        if (id === latest.current) setLoading(false);
      }
    },
    [tab, term]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(() => load(true), 6000);
    return () => clearInterval(id);
  }, [load]);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2800);
  };

  async function update(o: Order, body: Record<string, unknown>) {
    try {
      const { order } = await api<{ order: Order }>(`/api/orders/${o.code}`, "PATCH", body);
      setOrders((list) => list.map((x) => (x.code === o.code ? order : x)));
      return order;
    } catch (e) {
      flash((e as Error).message);
    }
  }

  async function confirmPay() {
    if (!paying) return;
    const cashNum = Number(cash.replace(/\D/g, "")) || null;
    const order = await update(paying, { action: "pay", cashReceived: paying.payment_method === "cash" ? cashNum : null });
    if (order) {
      window.open(`/struk/${order.code}?print=1`, "_blank", "width=420,height=720");
      setPaying(null);
      setCash("");
    }
  }

  async function sendEmail(o: Order) {
    try {
      const { status, error } = await api<{ status: string; error?: string }>(`/api/orders/${o.code}/email`, "POST");
      flash(status === "sent" ? `Struk terkirim ke ${o.customer_email}` : status === "not_configured" ? "SMTP belum dikonfigurasi di .env.local" : status === "no_email" ? "Pesanan tanpa email" : `Gagal mengirim: ${error ?? "cek log server"}`);
    } catch (e) {
      flash((e as Error).message);
    }
  }

  const cashNum = Number(cash.replace(/\D/g, "")) || 0;

  return (
    <div>
      <PageHeader title="Pesanan" subtitle="Live · diperbarui tiap 6 detik">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Kode / nama" className={`${inputCls} w-48 pl-9`} />
        </div>
        <Btn variant="light" onClick={() => load()} aria-label="Muat ulang">
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        </Btn>
      </PageHeader>

      <div className="no-scroll mb-5 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.k} onClick={() => { if (t.k === tab) return; setOrders([]); setLoading(true); setTab(t.k); }} className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === t.k ? "text-cream" : "bg-white text-muted"}`}>
            {tab === t.k && <motion.span layoutId="order-tab" className="absolute inset-0 rounded-full bg-espresso" />}
            <span className="relative">{t.t}</span>
          </button>
        ))}
      </div>

      {!orders.length && (
        <div className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">{loading ? "Memuat pesanan…" : "Tidak ada pesanan di tab ini."}</div>
      )}

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        <AnimatePresence initial={false}>
          {orders.map((o) => {
            const next = NEXT[o.status];
            const isNew = fresh.has(o.code);
            return (
              <motion.div
                key={o.code}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className={`flex flex-col rounded-2xl border bg-white p-5 ${isNew ? "border-caramel ring-4 ring-caramel/20" : "border-line"}`}
                onMouseEnter={() => isNew && setFresh((f) => { const n = new Set(f); n.delete(o.code); return n; })}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-2xl font-black">{o.code.split("-").pop()}</span>
                      {isNew && <Badge tone="amber"><BellRing size={11} /> Baru</Badge>}
                    </div>
                    <div className="font-mono text-[11px] text-muted">{o.code} · {timeOnly(o.created_at)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{o.table_number ? `Meja ${o.table_number}` : "Take away"}</div>
                    <div className="text-xs text-muted">{o.customer_name}</div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
                  <Badge tone={o.payment_status === "paid" ? "green" : "amber"}>{o.payment_status === "paid" ? "Lunas" : "Belum bayar"}</Badge>
                  <Badge>{o.payment_method === "cash" ? <><Store size={11} /> Kasir</> : <><QrCode size={11} /> Online</>}</Badge>
                  <Badge>{o.source === "qr" ? "Scan QR" : "POS"}</Badge>
                </div>
                <ul className="mt-4 flex-1 space-y-1 border-t border-dashed border-line pt-3 text-sm">
                  {o.items.map((i) => (
                    <li key={i.id}>
                      <div className="flex justify-between gap-2">
                        <span><b>{i.qty}×</b> {i.name} <TempBadge temp={i.temp} /></span>
                        <span className="font-mono text-xs text-muted">{rupiah(i.qty * i.price)}</span>
                      </div>
                      {i.note && <div className="pl-6 text-xs italic text-caramel">“{i.note}”</div>}
                    </li>
                  ))}
                  {o.note && <li className="rounded-lg bg-cream px-2 py-1 text-xs">Catatan: {o.note}</li>}
                </ul>
                <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
                  <span className="label text-muted">Total</span>
                  <span className="font-display text-xl font-black">{rupiah(o.total)}</span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {o.payment_status === "unpaid" && o.status !== "cancelled" && (
                    <Btn onClick={() => { setPaying(o); setCash(""); }} className="flex-1">
                      <Banknote size={15} /> Terima bayar
                    </Btn>
                  )}
                  {next && o.status !== "cancelled" && (
                    <Btn variant={o.payment_status === "unpaid" ? "light" : "dark"} onClick={() => update(o, { status: next.s })} className="flex-1">
                      {next.t} <ChevronRight size={15} />
                    </Btn>
                  )}
                  {o.payment_status === "paid" && (
                    <Btn variant="light" onClick={() => window.open(`/struk/${o.code}?print=1`, "_blank", "width=420,height=720")} title="Cetak struk">
                      <Printer size={15} />
                    </Btn>
                  )}
                  {o.payment_status === "paid" && o.customer_email && (
                    <Btn variant="light" onClick={() => sendEmail(o)} title={smtpReady ? `Kirim struk ke ${o.customer_email}` : "SMTP belum dikonfigurasi"}>
                      <Mail size={15} />
                    </Btn>
                  )}
                  {o.status !== "cancelled" && o.status !== "completed" && o.payment_status === "unpaid" && (
                    <Btn variant="ghost" onClick={() => confirm(`Batalkan pesanan ${o.code}?`) && update(o, { status: "cancelled" })} title="Batalkan">
                      <X size={15} />
                    </Btn>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <Modal open={!!paying} onClose={() => setPaying(null)} title="Terima pembayaran">
        {paying && (
          <div>
            <div className="rounded-2xl bg-cream p-4">
              <div className="flex justify-between text-sm"><span className="text-muted">{paying.code}</span><span>{paying.customer_name}</span></div>
              <div className="font-display mt-2 text-4xl font-black">{rupiah(paying.total)}</div>
              <div className="text-sm text-muted">{paying.payment_method === "cash" ? "Pembayaran tunai di kasir" : "Pesanan online, konfirmasi manual (mis. QRIS di kasir)"}</div>
            </div>
            {paying.payment_method === "cash" && (
              <div className="mt-4">
                <input autoFocus inputMode="numeric" value={cash ? cashNum.toLocaleString("id-ID") : ""} onChange={(e) => setCash(e.target.value)} placeholder="Uang diterima (opsional)" className={inputCls} />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[paying.total, Math.ceil(paying.total / 10000) * 10000, Math.ceil(paying.total / 50000) * 50000, 100000]
                    .filter((v, i, a) => v >= paying.total && a.indexOf(v) === i)
                    .map((v) => (
                      <button key={v} onClick={() => setCash(String(v))} className="rounded-full bg-cream px-3 py-1 font-mono text-xs font-semibold">
                        {v === paying.total ? "Uang pas" : rupiah(v)}
                      </button>
                    ))}
                </div>
                {cashNum > 0 && (
                  <div className={`mt-3 flex justify-between font-semibold ${cashNum < paying.total ? "text-red-600" : "text-emerald-700"}`}>
                    <span>Kembalian</span>
                    <span>{rupiah(cashNum - paying.total)}</span>
                  </div>
                )}
              </div>
            )}
            <Btn onClick={confirmPay} disabled={paying.payment_method === "cash" && cashNum > 0 && cashNum < paying.total} className="mt-5 w-full py-3">
              <Printer size={16} /> Konfirmasi & cetak struk
            </Btn>
          </div>
        )}
      </Modal>

      <AnimatePresence>
        {msg && (
          <motion.div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-espresso px-5 py-3 text-sm text-cream shadow-xl" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}>
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
