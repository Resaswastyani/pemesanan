"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, Search, Layers } from "lucide-react";
import ProductVisual from "@/components/brand/ProductVisual";
import { Btn, Field, Modal, PageHeader, api, inputCls } from "@/components/admin/ui";
import { rupiah } from "@/lib/format";
import type { Category, Product, Layer } from "@/lib/types";
import { TEMP_OPTION_LABEL, tempOptions, type TempOption } from "@/lib/temp";
import { TempBadge } from "@/components/TempPicker";

const PARTICLES = ["beans", "ice", "leaf", "berry", "drops", "cocoa", "crumbs", "steam"];
const TOPPINGS = ["none", "foam", "cocoa", "crumb", "drizzle"];

function blank(categoryId: number): Product {
  return {
    id: 0,
    category_id: categoryId,
    name: "",
    subtitle: "",
    slug: "",
    description: "",
    price: 20000,
    kind: "drink",
    temps: "both",
    image_url: null,
    theme: { bg: "#F1E4D3", fg: "#3A2216", accent: "#B5713E", liquid: "#8C5A3A", word: "", particle: "beans" },
    visual: { cup: "iced", layers: [{ c: "#F4EADB", h: 0.15 }, { c: "#A26B45", h: 0.45 }, { c: "#E9DCC8", h: 0.4 }], topping: "none" },
    details: { kcal: 150, caffeine: 60, sugar: "", size: "350 ml", notes: "", mood: "" },
    available: true,
    sort: 0,
  };
}

function Color({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 rounded-xl border border-line bg-white px-2 py-1.5">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-7 w-7 cursor-pointer rounded-md border-0 bg-transparent p-0" />
      <span className="label text-muted">{label}</span>
    </label>
  );
}

export default function MenuManager({ initialCategories, initialProducts }: { initialCategories: Category[]; initialProducts: Product[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [products, setProducts] = useState(initialProducts);
  const [term, setTerm] = useState("");
  const [edit, setEdit] = useState<Product | null>(null);
  const [catEdit, setCatEdit] = useState<Partial<Category> | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setEdit((e) => (e ? { ...e, [k]: v } : e));
  const setTheme = (k: keyof Product["theme"], v: string) => setEdit((e) => (e ? { ...e, theme: { ...e.theme, [k]: v } } : e));
  const setDetail = (k: keyof Product["details"], v: string | number) => setEdit((e) => (e ? { ...e, details: { ...e.details, [k]: v } } : e));
  const setVisual = (patch: Partial<Product["visual"]>) => setEdit((e) => (e ? { ...e, visual: { ...e.visual, ...patch } } : e));
  const setLayer = (i: number, patch: Partial<Layer>) =>
    setEdit((e) => (e ? { ...e, visual: { ...e.visual, layers: (e.visual.layers || []).map((l, j) => (j === i ? { ...l, ...patch } : l)) } } : e));

  async function save() {
    if (!edit) return;
    setBusy(true);
    setErr(null);
    try {
      const { product } = edit.id
        ? await api<{ product: Product }>(`/api/products/${edit.id}`, "PATCH", edit)
        : await api<{ product: Product }>("/api/products", "POST", edit);
      setProducts((ps) => (edit.id ? ps.map((p) => (p.id === product.id ? product : p)) : [...ps, product]));
      setEdit(null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: Product) {
    if (!confirm(`Hapus menu "${p.name}"? Riwayat pesanan tetap tersimpan.`)) return;
    await api(`/api/products/${p.id}`, "DELETE");
    setProducts((ps) => ps.filter((x) => x.id !== p.id));
  }

  async function toggle(p: Product) {
    const { product } = await api<{ product: Product }>(`/api/products/${p.id}`, "PATCH", { available: !p.available });
    setProducts((ps) => ps.map((x) => (x.id === p.id ? product : x)));
  }

  async function saveCat() {
    if (!catEdit) return;
    setErr(null);
    try {
      const { category } = catEdit.id
        ? await api<{ category: Category }>(`/api/categories/${catEdit.id}`, "PATCH", catEdit)
        : await api<{ category: Category }>("/api/categories", "POST", catEdit);
      setCategories((cs) => (catEdit.id ? cs.map((c) => (c.id === category.id ? category : c)) : [...cs, category]));
      setCatEdit(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function removeCat(c: Category) {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;
    try {
      await api(`/api/categories/${c.id}`, "DELETE");
      setCategories((cs) => cs.filter((x) => x.id !== c.id));
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader title="Menu" subtitle={`${products.length} item · ${categories.length} kategori`}>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Cari menu" className={`${inputCls} w-48 pl-9`} />
        </div>
        <Btn variant="light" onClick={() => setCatEdit({ name: "", tagline: "" })}>
          <Layers size={15} /> Kategori
        </Btn>
        <Btn onClick={() => { setErr(null); setEdit(blank(categories[0]?.id ?? 0)); }}>
          <Plus size={15} /> Menu baru
        </Btn>
      </PageHeader>

      {categories.map((c) => {
        const items = products.filter((p) => p.category_id === c.id && p.name.toLowerCase().includes(term.toLowerCase()));
        return (
          <section key={c.id} className="mb-8">
            <div className="mb-3 flex items-center gap-3">
              <h2 className="font-display text-xl font-bold">{c.name}</h2>
              <span className="text-sm text-muted">{c.tagline}</span>
              <button onClick={() => setCatEdit(c)} className="text-muted hover:text-espresso" aria-label="Ubah kategori"><Pencil size={14} /></button>
              <button onClick={() => removeCat(c)} className="text-muted hover:text-red-600" aria-label="Hapus kategori"><Trash2 size={14} /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {items.map((p) => (
                <div key={p.id} className={`flex items-center gap-4 rounded-2xl border border-line bg-white p-3 ${p.available ? "" : "opacity-60"}`}>
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl" style={{ background: p.theme.bg }}>
                    <div className={`h-[72px] ${p.kind === "food" ? "w-[72px]" : "w-10"}`}>
                      <ProductVisual product={p} className="h-full w-full" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{p.name}</div>
                    <div className="font-display truncate text-xs italic text-muted">{p.subtitle}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-sm font-bold">
                      {rupiah(p.price)}
                      {tempOptions(p).map((t) => <TempBadge key={t} temp={t} className="ml-1 font-sans" />)}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <button onClick={() => toggle(p)} className={`relative h-5 w-9 rounded-full transition ${p.available ? "bg-emerald-600" : "bg-line"}`} aria-label="Ketersediaan" title={p.available ? "Tersedia" : "Habis"}>
                        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${p.available ? "left-[18px]" : "left-0.5"}`} />
                      </button>
                      <span className="text-xs text-muted">{p.available ? "Tersedia" : "Habis"}</span>
                      <span className="ml-auto flex gap-1">
                        <button onClick={() => { setErr(null); setEdit(p); }} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" aria-label="Ubah"><Pencil size={14} /></button>
                        <button onClick={() => remove(p)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-red-50 hover:text-red-600" aria-label="Hapus"><Trash2 size={14} /></button>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {!items.length && <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Belum ada menu</div>}
            </div>
          </section>
        );
      })}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ubah menu" : "Menu baru"} wide>
        {edit && (
          <div className="grid gap-6 md:grid-cols-[220px_1fr]">
            <div>
              <div className="relative sticky top-0 aspect-[3/4] overflow-hidden rounded-2xl" style={{ background: edit.theme.bg }}>
                <div className="font-display pointer-events-none absolute inset-0 grid select-none place-items-center text-6xl font-black" style={{ color: edit.theme.fg, opacity: 0.08 }}>{edit.theme.word || edit.name.split(" ")[0]}</div>
                <div className="absolute inset-0 flex items-center justify-center p-5">
                  <div className={edit.kind === "food" ? "w-full" : "aspect-[300/540] h-full"}>
                    <ProductVisual product={edit} className="h-full w-full" />
                  </div>
                </div>
              </div>
              <p className="label mt-2 text-center text-muted">Pratinjau langsung</p>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nama"><input value={edit.name} onChange={(e) => set("name", e.target.value)} className={inputCls} /></Field>
                <Field label="Sub-judul (italic)"><input value={edit.subtitle} onChange={(e) => set("subtitle", e.target.value)} className={inputCls} /></Field>
                <Field label="Kategori">
                  <select value={edit.category_id} onChange={(e) => set("category_id", Number(e.target.value))} className={inputCls}>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
                <Field label="Harga (Rp)"><input type="number" min={0} step={500} value={edit.price} onChange={(e) => set("price", Number(e.target.value))} className={inputCls} /></Field>
                <Field label="Jenis">
                  <select value={edit.kind} onChange={(e) => set("kind", e.target.value as Product["kind"])} className={inputCls}>
                    <option value="drink">Minuman (cup AzyCoffee)</option>
                    <option value="food">Makanan (foto di piring)</option>
                  </select>
                </Field>
                {edit.kind === "drink" && (
                  <Field label="Pilihan suhu">
                    <select value={edit.temps} onChange={(e) => set("temps", e.target.value as TempOption)} className={inputCls}>
                      {(Object.keys(TEMP_OPTION_LABEL) as TempOption[]).map((k) => (
                        <option key={k} value={k}>{TEMP_OPTION_LABEL[k]}</option>
                      ))}
                    </select>
                  </Field>
                )}
                <Field label="Kata latar (ghost word)"><input value={edit.theme.word} maxLength={12} onChange={(e) => setTheme("word", e.target.value)} className={inputCls} /></Field>
              </div>
              <Field label="Deskripsi"><textarea rows={2} value={edit.description} onChange={(e) => set("description", e.target.value)} className={inputCls} /></Field>
              {(edit.kind === "food" || edit.image_url) && (
                <Field label="URL foto (makanan, atau foto asli minuman)">
                  <input value={edit.image_url || ""} onChange={(e) => set("image_url", e.target.value || null)} placeholder="https://…" className={inputCls} />
                </Field>
              )}
              {edit.kind === "drink" && (
                <div className="rounded-2xl border border-line p-4">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="label text-muted">Cup</span>
                    {(["iced", "hot"] as const).map((c) => (
                      <button key={c} onClick={() => setVisual({ cup: c })} className={`rounded-full px-3 py-1 text-xs font-semibold ${edit.visual.cup === c ? "bg-espresso text-cream" : "bg-cream"}`}>
                        {c === "iced" ? "Es (gelas plastik)" : "Panas (paper cup)"}
                      </button>
                    ))}
                  </div>
                  {edit.visual.cup === "hot" ? (
                    <div className="flex gap-2">
                      <Color label="Cup" value={edit.visual.body || "#F5EEE4"} onChange={(v) => setVisual({ body: v })} />
                      <Color label="Sleeve" value={edit.visual.sleeve || "#B98A5E"} onChange={(v) => setVisual({ sleeve: v })} />
                    </div>
                  ) : (
                    <>
                      <div className="label mb-2 text-muted">Lapisan minuman (atas → bawah)</div>
                      <div className="space-y-2">
                        {(edit.visual.layers || []).map((l, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <input type="color" value={l.c} onChange={(e) => setLayer(i, { c: e.target.value })} className="h-8 w-8 cursor-pointer rounded-md border-0 p-0" />
                            <input type="range" min={0.05} max={1} step={0.01} value={l.h} onChange={(e) => setLayer(i, { h: Number(e.target.value) })} className="flex-1 accent-espresso" />
                            <button onClick={() => setVisual({ layers: (edit.visual.layers || []).filter((_, j) => j !== i) })} className="text-muted hover:text-red-600" aria-label="Hapus lapisan"><Trash2 size={14} /></button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Btn variant="light" className="!px-3 !py-1 text-xs" onClick={() => setVisual({ layers: [...(edit.visual.layers || []), { c: "#8C5A3A", h: 0.25 }] })}>
                          <Plus size={12} /> Lapisan
                        </Btn>
                        <span className="label ml-2 text-muted">Topping</span>
                        <select value={edit.visual.topping || "none"} onChange={(e) => setVisual({ topping: e.target.value })} className="rounded-lg border border-line px-2 py-1 text-xs">
                          {TOPPINGS.map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </div>
                    </>
                  )}
                </div>
              )}
              <div>
                <div className="label mb-2 text-muted">Tema halaman produk</div>
                <div className="flex flex-wrap gap-2">
                  <Color label="Latar" value={edit.theme.bg} onChange={(v) => setTheme("bg", v)} />
                  <Color label="Teks" value={edit.theme.fg} onChange={(v) => setTheme("fg", v)} />
                  <Color label="Aksen" value={edit.theme.accent} onChange={(v) => setTheme("accent", v)} />
                  <Color label="Cairan" value={edit.theme.liquid} onChange={(v) => setTheme("liquid", v)} />
                  <select value={edit.theme.particle} onChange={(e) => setTheme("particle", e.target.value)} className="rounded-xl border border-line px-2 text-xs">
                    {PARTICLES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Kalori"><input type="number" value={edit.details.kcal} onChange={(e) => setDetail("kcal", Number(e.target.value))} className={inputCls} /></Field>
                <Field label={edit.kind === "food" ? "Intensitas %" : "Kafein %"}><input type="number" min={0} max={100} value={edit.details.caffeine} onChange={(e) => setDetail("caffeine", Number(e.target.value))} className={inputCls} /></Field>
                <Field label="Gula"><input value={edit.details.sugar} onChange={(e) => setDetail("sugar", e.target.value)} className={inputCls} /></Field>
                <Field label="Ukuran / porsi"><input value={edit.details.size} onChange={(e) => setDetail("size", e.target.value)} className={inputCls} /></Field>
                <Field label="Mood"><input value={edit.details.mood} onChange={(e) => setDetail("mood", e.target.value)} className={inputCls} /></Field>
                <Field label="Komposisi"><input value={edit.details.notes} onChange={(e) => setDetail("notes", e.target.value)} className={inputCls} /></Field>
              </div>
              {err && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
              <div className="flex justify-end gap-2">
                <Btn variant="light" onClick={() => setEdit(null)}>Batal</Btn>
                <Btn onClick={save} disabled={busy}>{busy ? "Menyimpan…" : "Simpan menu"}</Btn>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!catEdit} onClose={() => setCatEdit(null)} title={catEdit?.id ? "Ubah kategori" : "Kategori baru"}>
        {catEdit && (
          <div className="space-y-3">
            <Field label="Nama"><input value={catEdit.name || ""} onChange={(e) => setCatEdit({ ...catEdit, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Tagline"><input value={catEdit.tagline || ""} onChange={(e) => setCatEdit({ ...catEdit, tagline: e.target.value })} className={inputCls} /></Field>
            {err && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
            <Btn onClick={saveCat} className="w-full">Simpan</Btn>
          </div>
        )}
      </Modal>
    </div>
  );
}
