"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { lineKey, defaultTemp, tempOptions, type Temp } from "@/lib/temp";
import { TempToggle } from "@/components/TempPicker";
import { Minus, Plus, Search, Trash2, Banknote, QrCode, Loader2, CheckCircle2, Printer, ShoppingCart, MessageSquarePlus } from "lucide-react";
import ProductVisual from "@/components/brand/ProductVisual";
import { Btn, Modal, api, inputCls } from "@/components/admin/ui";
import { rupiah } from "@/lib/format";
import type { Category, DiningTable, PricingSettings, Product } from "@/lib/types";

type Line = { product: Product; qty: number; note: string; temp: Temp | null };
const keyOf = (l: Line) => lineKey(l.product.id, l.temp);

export default function Pos({ categories, products, pricing, tables }: { categories: Category[]; products: Product[]; pricing: PricingSettings; tables: DiningTable[] }) {
  const [cat, setCat] = useState<number | "all">("all");
  const [term, setTerm] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [noteOpen, setNoteOpen] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tableId, setTableId] = useState<string>("");
  const [method, setMethod] = useState<"cash" | "online">("cash");
  const [cash, setCash] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; change: number | null } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const list = useMemo(
    () => products.filter((p) => (cat === "all" || p.category_id === cat) && p.name.toLowerCase().includes(term.toLowerCase())),
    [products, cat, term]
  );

  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const service = Math.round((subtotal * pricing.service_rate) / 100);
  const tax = Math.round(((subtotal + service) * pricing.tax_rate) / 100);
  const total = subtotal + service + tax;
  const cashNum = Number(cash.replace(/\D/g, "")) || 0;
  const change = method === "cash" && cashNum ? cashNum - total : null;
  const count = lines.reduce((s, l) => s + l.qty, 0);

  const add = (p: Product) => {
    const temp = defaultTemp(p);
    const k = lineKey(p.id, temp);
    setLines((ls) => (ls.some((l) => keyOf(l) === k) ? ls.map((l) => (keyOf(l) === k ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { product: p, qty: 1, note: "", temp }]));
  };
  const setQty = (key: string, q: number) => setLines((ls) => (q <= 0 ? ls.filter((l) => keyOf(l) !== key) : ls.map((l) => (keyOf(l) === key ? { ...l, qty: q } : l))));
  const setNote = (key: string, note: string) => setLines((ls) => ls.map((l) => (keyOf(l) === key ? { ...l, note } : l)));
  // ganti suhu; kalau baris dengan suhu itu sudah ada, keduanya digabung
  const setTemp = (key: string, temp: Temp) =>
    setLines((ls) => {
      const line = ls.find((l) => keyOf(l) === key);
      if (!line || line.temp === temp) return ls;
      const target = lineKey(line.product.id, temp);
      const rest = ls.filter((l) => keyOf(l) !== key);
      return rest.some((l) => keyOf(l) === target)
        ? rest.map((l) => (keyOf(l) === target ? { ...l, qty: l.qty + line.qty, note: l.note || line.note } : l))
        : ls.map((l) => (keyOf(l) === key ? { ...l, temp } : l));
    });

  async function checkout(paidNow: boolean) {
    setError(null);
    if (!lines.length) return setError("Keranjang kosong");
    if (paidNow && method === "cash" && cashNum < total) return setError("Uang diterima kurang dari total");
    setBusy(true);
    try {
      const { code } = await api<{ code: string }>("/api/orders", "POST", {
        source: "pos",
        items: lines.map((l) => ({ productId: l.product.id, qty: l.qty, note: l.note, temp: l.temp })),
        customerName: name.trim() || "Pelanggan",
        customerEmail: email.trim() || null,
        tableId: tableId ? Number(tableId) : null,
        orderType: tableId ? "dine_in" : "take_away",
        paymentMethod: method,
        paidNow,
        cashReceived: paidNow && method === "cash" ? cashNum : null,
      });
      if (paidNow) window.open(`/struk/${code}?print=1`, "_blank", "width=420,height=720");
      setDone({ code, change: paidNow && method === "cash" ? cashNum - total : null });
      setLines([]);
      setName("");
      setEmail("");
      setCash("");
      setTableId("");
      setCartOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const quick = [total, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000, 100000].filter((v, i, a) => v >= total && a.indexOf(v) === i).slice(0, 4);

  const cartPanel = (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
        <h2 className="font-display text-xl font-black">Pesanan baru{lines.length > 0 && <span className="ml-2 align-middle font-sans text-xs font-semibold text-muted">{lines.reduce((s, l) => s + l.qty, 0)} item</span>}</h2>
        {lines.length > 0 && (
          <button onClick={() => setLines([])} className="label text-muted hover:text-red-600">
            Kosongkan
          </button>
        )}
      </div>
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
      <div className="space-y-2 px-5 py-3">
        {!lines.length && <div className="grid min-h-32 place-items-center text-sm text-muted">Tap menu untuk menambahkan</div>}
        <AnimatePresence initial={false}>
          {lines.map((l) => (
            <motion.div key={keyOf(l)} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="rounded-xl border border-line px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{l.product.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted">{rupiah(l.product.price)}</span>
                    {l.product.kind === "drink" && <TempToggle size="sm" options={tempOptions(l.product)} value={l.temp} onChange={(t) => setTemp(keyOf(l), t)} />}
                  </div>
                </div>
                <div className="flex items-center rounded-full border border-line">
                  <button className="grid h-7 w-7 place-items-center" onClick={() => setQty(keyOf(l), l.qty - 1)} aria-label="Kurangi">
                    <Minus size={12} />
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{l.qty}</span>
                  <button className="grid h-7 w-7 place-items-center" onClick={() => setQty(keyOf(l), l.qty + 1)} aria-label="Tambah">
                    <Plus size={12} />
                  </button>
                </div>
                <button
                  onClick={() => setNoteOpen((s) => new Set(s).add(keyOf(l)))}
                  className={`hover:text-espresso ${l.note ? "text-caramel" : "text-muted"}`}
                  aria-label="Tambah catatan"
                  title="Catatan item"
                >
                  <MessageSquarePlus size={14} />
                </button>
                <button onClick={() => setQty(keyOf(l), 0)} className="text-muted hover:text-red-600" aria-label="Hapus">
                  <Trash2 size={14} />
                </button>
              </div>
              {(l.note || noteOpen.has(keyOf(l))) && (
              <input
                autoFocus={!l.note}
                value={l.note}
                onChange={(e) => setNote(keyOf(l), e.target.value)}
                placeholder="Catatan item"
                className="mt-1.5 w-full rounded-lg bg-cream px-2.5 py-1 text-xs outline-none"
              />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="space-y-3 border-t border-line px-5 py-4">
        <div className="grid grid-cols-2 gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama pelanggan" className={inputCls} />
          <select value={tableId} onChange={(e) => setTableId(e.target.value)} className={inputCls}>
            <option value="">Take away</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                Meja {t.number}
              </option>
            ))}
          </select>
        </div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (opsional, untuk struk digital)" className={inputCls} />
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "cash" as const, t: "Tunai", i: Banknote },
            { v: "online" as const, t: "QRIS / E-wallet", i: QrCode },
          ].map((m) => (
            <button key={m.v} onClick={() => setMethod(m.v)} className={`flex items-center justify-center gap-2 rounded-xl border-2 py-2.5 text-sm font-semibold ${method === m.v ? "border-espresso bg-espresso text-cream" : "border-line"}`}>
              <m.i size={16} /> {m.t}
            </button>
          ))}
        </div>
        {method === "cash" && (
          <div>
            <input inputMode="numeric" value={cash ? Number(cash.replace(/\D/g, "")).toLocaleString("id-ID") : ""} onChange={(e) => setCash(e.target.value)} placeholder="Uang diterima" className={inputCls} />
            {total > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {quick.map((v) => (
                  <button key={v} onClick={() => setCash(String(v))} className="rounded-full bg-cream px-3 py-1 font-mono text-xs font-semibold hover:bg-line">
                    {v === total ? "Uang pas" : rupiah(v)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>
      <div className="shrink-0 space-y-3 border-t border-line bg-white px-5 py-4 shadow-[0_-8px_20px_rgba(43,26,18,.05)]">
        <div className="space-y-0.5 text-sm">
          <div className="flex justify-between text-muted"><span>Subtotal</span><span>{rupiah(subtotal)}</span></div>
          {service > 0 && <div className="flex justify-between text-muted"><span>Service</span><span>{rupiah(service)}</span></div>}
          <div className="flex justify-between text-muted"><span>Pajak {pricing.tax_rate}%</span><span>{rupiah(tax)}</span></div>
          <div className="flex justify-between pt-1 text-lg font-bold"><span>Total</span><span className="font-display">{rupiah(total)}</span></div>
          {change != null && <div className={`flex justify-between font-semibold ${change < 0 ? "text-red-600" : "text-emerald-700"}`}><span>Kembalian</span><span>{rupiah(change)}</span></div>}
        </div>
        {error && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Btn variant="light" disabled={busy || !lines.length} onClick={() => checkout(false)} title="Simpan sebagai pesanan belum dibayar">
            Simpan
          </Btn>
          <Btn disabled={busy || !lines.length} onClick={() => checkout(true)} className="py-3">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Printer size={16} />} Bayar & cetak struk
          </Btn>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_460px]">
      <div>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="label text-muted">Point of sale</div>
            <h1 className="font-display text-3xl font-black sm:text-4xl">Kasir</h1>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Cari menu…" className={`${inputCls} pl-10`} />
          </div>
        </div>
        <div className="no-scroll mb-5 flex gap-2 overflow-x-auto">
          {[{ id: "all" as const, name: "Semua" }, ...categories].map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c.id ? "bg-espresso text-cream" : "bg-white text-muted hover:text-espresso"}`}>
              {c.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {list.map((p) => {
            const inCart = lines.filter((l) => l.product.id === p.id).reduce((s, l) => s + l.qty, 0);
            return (
              <motion.button key={p.id} whileTap={{ scale: 0.96 }} onClick={() => add(p)} className="group relative overflow-hidden rounded-2xl border border-line bg-white text-left transition hover:shadow-[0_10px_30px_rgba(43,26,18,.08)]">
                <div className="grid h-32 place-items-center" style={{ background: p.theme.bg }}>
                  <div className={`h-28 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105 ${p.kind === "food" ? "w-28" : "w-16"}`}>
                    <ProductVisual product={p} className="h-full w-full" />
                  </div>
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-semibold">{p.name}</div>
                  <div className="font-mono text-xs text-muted">{rupiah(p.price)}</div>
                </div>
                {inCart > 0 && <span className="absolute right-2 top-2 grid h-7 min-w-7 place-items-center rounded-full bg-espresso px-1.5 text-xs font-bold text-cream">{inCart}</span>}
              </motion.button>
            );
          })}
        </div>
      </div>

      <aside className="sticky top-6 hidden h-[calc(100dvh-5rem)] overflow-hidden rounded-2xl border border-line bg-white xl:block">{cartPanel}</aside>

      {/* mobile/tablet cart */}
      <button onClick={() => setCartOpen(true)} className="fixed bottom-5 right-5 z-30 flex items-center gap-3 rounded-full bg-espresso py-3 pl-5 pr-3 font-semibold text-cream shadow-2xl xl:hidden">
        <ShoppingCart size={18} /> {rupiah(total)}
        <span className="grid h-8 min-w-8 place-items-center rounded-full bg-caramel px-2 text-sm text-espresso">{count}</span>
      </button>
      <AnimatePresence>
        {cartOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-espresso/40 xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)} />
            <motion.div className="fixed inset-x-0 bottom-0 z-50 h-[88dvh] overflow-hidden rounded-t-3xl bg-white xl:hidden" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 280, damping: 32 }}>
              {cartPanel}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Modal open={!!done} onClose={() => setDone(null)} title="Transaksi tersimpan">
        {done && (
          <div className="text-center">
            <CheckCircle2 size={48} className="mx-auto text-emerald-600" />
            <div className="mt-3 font-mono text-sm font-bold">{done.code}</div>
            {done.change != null && (
              <div className="mt-4 rounded-2xl bg-cream p-4">
                <div className="label text-muted">Kembalian</div>
                <div className="font-display text-4xl font-black">{rupiah(done.change)}</div>
              </div>
            )}
            <div className="mt-5 flex justify-center gap-2">
              <Btn variant="light" onClick={() => window.open(`/struk/${done.code}?print=1`, "_blank", "width=420,height=720")}>
                <Printer size={16} /> Cetak ulang
              </Btn>
              <Btn onClick={() => setDone(null)}>Transaksi baru</Btn>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
