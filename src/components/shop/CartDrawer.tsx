"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, X, Store, Smartphone, Loader2, ArrowLeft, Trash2 } from "lucide-react";
import ProductVisual from "@/components/brand/ProductVisual";
import { rupiah } from "@/lib/format";
import type { CartLine, PricingSettings, Product } from "@/lib/types";
import { lineKey, tempOptions, type Temp } from "@/lib/temp";
import { TempToggle } from "@/components/TempPicker";

type Props = {
  open: boolean;
  onClose: () => void;
  cart: CartLine[];
  products: Product[];
  pricing: PricingSettings;
  tableNumber: number | null;
  tableNumbers: number[];
  setQty: (key: string, qty: number) => void;
  setNote: (key: string, note: string) => void;
  setTemp: (key: string, temp: Temp) => void;
  onSubmit: (data: {
    customerName: string;
    customerEmail: string;
    paymentMethod: "cash" | "online";
    note: string;
    orderType: "dine_in" | "take_away";
    tableNumber: number | null;
  }) => Promise<string | null>;
};

export default function CartDrawer({ open, onClose, cart, products, pricing, tableNumber, tableNumbers, setQty, setNote, setTemp, onSubmit }: Props) {
  const [step, setStep] = useState<"cart" | "checkout">("cart");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setOrderNote] = useState("");
  const [method, setMethod] = useState<"cash" | "online">("cash");
  const [orderType, setOrderType] = useState<"dine_in" | "take_away">(tableNumber ? "dine_in" : "take_away");
  const [manualTable, setManualTable] = useState<number | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lines = cart
    .map((l) => ({ ...l, key: lineKey(l.productId, l.temp), product: products.find((p) => p.id === l.productId) }))
    .filter((l): l is CartLine & { key: string; product: Product } => !!l.product);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const service = Math.round((subtotal * pricing.service_rate) / 100);
  const tax = Math.round(((subtotal + service) * pricing.tax_rate) / 100);
  const total = subtotal + service + tax;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (method === "online" && !email.trim()) return setError("Email wajib untuk pembayaran online, struk akan dikirim ke sana.");
    if (orderType === "dine_in" && !tableNumber && !manualTable) return setError("Pilih nomor meja kamu.");
    setBusy(true);
    const err = await onSubmit({
      customerName: name,
      customerEmail: email,
      paymentMethod: method,
      note,
      orderType,
      tableNumber: tableNumber ?? (manualTable === "" ? null : Number(manualTable)),
    });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-espresso/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-paper shadow-2xl sm:rounded-l-3xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div className="flex items-center gap-3">
                {step === "checkout" && (
                  <button onClick={() => setStep("cart")} className="grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Kembali">
                    <ArrowLeft size={16} />
                  </button>
                )}
                <div>
                  <div className="label text-muted">{step === "cart" ? "Langkah 1 dari 2" : "Langkah 2 dari 2"}</div>
                  <h2 className="font-display text-2xl font-black">{step === "cart" ? "Pesananmu" : "Checkout"}</h2>
                </div>
              </div>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            {step === "cart" ? (
              <div className="thin-scroll flex-1 overflow-y-auto px-6 py-4">
                {!lines.length && (
                  <div className="grid h-full place-items-center text-center text-muted">
                    <div>
                      <div className="font-display text-xl italic">Belum ada pesanan</div>
                      <p className="mt-1 text-sm">Pilih menu favoritmu lalu tekan “Tambah”.</p>
                    </div>
                  </div>
                )}
                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.key}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -30, height: 0 }}
                        className="rounded-2xl border border-line bg-white p-3"
                      >
                        <div className="flex gap-3">
                          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl" style={{ background: l.product.theme.bg }}>
                            <div className={`h-14 ${l.product.kind === "food" ? "w-14" : "w-8"}`}>
                              <ProductVisual product={l.product} className="h-full w-full" />
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-semibold leading-tight">{l.product.name}</div>
                                <div className="font-display text-xs italic text-muted">{l.product.subtitle}</div>
                                {l.product.kind === "drink" && (
                                  <TempToggle size="sm" className="mt-1.5" options={tempOptions(l.product)} value={l.temp ?? null} onChange={(t) => setTemp(l.key, t)} />
                                )}
                              </div>
                              <button onClick={() => setQty(l.key, 0)} className="text-muted hover:text-red-600" aria-label="Hapus">
                                <Trash2 size={15} />
                              </button>
                            </div>
                            <div className="mt-2 flex items-center justify-between">
                              <div className="flex items-center rounded-full border border-line">
                                <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(l.key, l.qty - 1)} aria-label="Kurangi">
                                  <Minus size={14} />
                                </button>
                                <span className="w-6 text-center text-sm font-bold">{l.qty}</span>
                                <button className="grid h-8 w-8 place-items-center" onClick={() => setQty(l.key, l.qty + 1)} aria-label="Tambah">
                                  <Plus size={14} />
                                </button>
                              </div>
                              <span className="font-mono text-sm font-bold">{rupiah(l.product.price * l.qty)}</span>
                            </div>
                          </div>
                        </div>
                        <input
                          value={l.note || ""}
                          onChange={(e) => setNote(l.key, e.target.value)}
                          placeholder="Catatan: less sugar, less ice…"
                          className="mt-2 w-full rounded-lg bg-cream px-3 py-2 text-xs outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-caramel/40"
                        />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            ) : (
              <form id="checkout" onSubmit={submit} className="thin-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <div className="grid grid-cols-2 gap-2 rounded-full bg-cream p-1 text-sm font-semibold">
                  {(["dine_in", "take_away"] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setOrderType(t)}
                      className={`rounded-full py-2 transition ${orderType === t ? "bg-espresso text-cream shadow" : "text-muted"}`}
                    >
                      {t === "dine_in" ? "Makan di sini" : "Bawa pulang"}
                    </button>
                  ))}
                </div>
                {orderType === "dine_in" && (
                  <label className="block">
                    <span className="label text-muted">Nomor meja</span>
                    {tableNumber ? (
                      <div className="mt-1 rounded-xl border border-line bg-white px-4 py-3 font-semibold">Meja {tableNumber} <span className="text-xs font-normal text-muted">(dari QR)</span></div>
                    ) : (
                      <select
                        value={manualTable}
                        onChange={(e) => setManualTable(e.target.value ? Number(e.target.value) : "")}
                        className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-caramel/40"
                      >
                        <option value="">Pilih meja…</option>
                        {tableNumbers.map((n) => (
                          <option key={n} value={n}>
                            Meja {n}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                )}
                <label className="block">
                  <span className="label text-muted">Nama pemesan</span>
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama untuk dipanggil" className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-caramel/40" />
                </label>
                <label className="block">
                  <span className="label text-muted">Email {method === "online" ? "(wajib, untuk struk)" : "(opsional)"}</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-caramel/40" />
                </label>

                <div>
                  <span className="label text-muted">Metode pembayaran</span>
                  <div className="mt-2 grid gap-2">
                    {[
                      { v: "cash" as const, icon: Store, t: "Bayar di Kasir", d: "Tunjukkan kode pesanan ke kasir. Struk dicetak." },
                      { v: "online" as const, icon: Smartphone, t: "Bayar Online", d: "QRIS · GoPay · OVO · DANA. Struk dikirim ke email." },
                    ].map((m) => (
                      <button
                        type="button"
                        key={m.v}
                        onClick={() => setMethod(m.v)}
                        className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${method === m.v ? "border-espresso bg-white" : "border-line bg-white/50"}`}
                      >
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${method === m.v ? "bg-espresso text-cream" : "bg-cream"}`}>
                          <m.icon size={18} />
                        </span>
                        <span>
                          <span className="block font-semibold">{m.t}</span>
                          <span className="block text-xs text-muted">{m.d}</span>
                        </span>
                        <span className={`ml-auto mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${method === m.v ? "border-espresso bg-espresso shadow-[inset_0_0_0_3px_white]" : "border-line"}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="label text-muted">Catatan pesanan (opsional)</span>
                  <textarea value={note} onChange={(e) => setOrderNote(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-caramel/40" />
                </label>
              </form>
            )}

            {lines.length > 0 && (
              <div className="border-t border-line bg-white/60 px-6 py-5">
                {error && <div className="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between text-muted"><span>Subtotal</span><span>{rupiah(subtotal)}</span></div>
                  {service > 0 && <div className="flex justify-between text-muted"><span>Service {pricing.service_rate}%</span><span>{rupiah(service)}</span></div>}
                  <div className="flex justify-between text-muted"><span>Pajak {pricing.tax_rate}%</span><span>{rupiah(tax)}</span></div>
                  <div className="flex justify-between pt-1 text-lg font-bold"><span>Total</span><span className="font-display">{rupiah(total)}</span></div>
                </div>
                {step === "cart" ? (
                  <button onClick={() => setStep("checkout")} className="mt-4 w-full rounded-full bg-espresso py-4 font-semibold text-cream transition hover:bg-roast">
                    Lanjut checkout
                  </button>
                ) : (
                  <button form="checkout" disabled={busy} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-4 font-semibold text-cream transition hover:bg-roast disabled:opacity-60">
                    {busy && <Loader2 size={18} className="animate-spin" />}
                    {method === "online" ? "Buat pesanan & bayar" : "Kirim pesanan"}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
