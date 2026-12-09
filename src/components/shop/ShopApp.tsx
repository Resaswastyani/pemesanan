"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import type { CartLine, Category, PricingSettings, Product } from "@/lib/types";
import { lineKey, resolveTemp, TEMP_LABEL, type Temp } from "@/lib/temp";
import Sidebar from "./Sidebar";
import Stage from "./Stage";
import CartDrawer from "./CartDrawer";

type Props = {
  categories: Category[];
  products: Product[];
  pricing: PricingSettings;
  storeName: string;
  table: { number: number; token: string } | null;
  tableNumbers: number[];
};

const CART_KEY = "azy_cart_v1";

export default function ShopApp({ categories, products, pricing, storeName, table, tableNumbers }: Props) {
  const router = useRouter();
  const [activeId, setActiveId] = useState(products[0]?.id);
  const [shownId, setShownId] = useState(products[0]?.id);
  const [wipe, setWipe] = useState<{ key: number; color: string } | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bagPulse, setBagPulse] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);
  // keranjang tersimpan baru ditulis ulang setelah dibaca; kalau tidak, render pertama
  // (keranjang masih kosong) menimpa isinya, terutama saat efek dijalankan dua kali di mode dev
  const [restored, setRestored] = useState(false);

  // keranjang di localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        // keranjang lama (sebelum ada pilihan suhu) diberi suhu bawaan menu
        const saved = (JSON.parse(raw) as CartLine[]).flatMap((l) => {
          const p = products.find((x) => x.id === l.productId);
          return p ? [{ ...l, temp: resolveTemp(p, l.temp) }] : [];
        });
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(saved);
      }
    } catch {}
    loaded.current = true;
    setRestored(true);
  }, [products]);
  useEffect(() => {
    if (restored && loaded.current) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, restored]);

  const shown = products.find((p) => p.id === shownId) ?? products[0];
  const category = categories.find((c) => c.id === shown?.category_id);
  const siblings = useMemo(() => products.filter((p) => p.category_id === shown?.category_id), [products, shown?.category_id]);
  const index = siblings.findIndex((p) => p.id === shown?.id);

  const select = useCallback(
    (p: Product) => {
      if (p.id === activeId) return;
      setActiveId(p.id);
      setWipe((w) => ({ key: (w?.key ?? 0) + 1, color: p.theme.liquid }));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setShownId(p.id), 520);
    },
    [activeId]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (cartOpen || menuOpen) return;
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const list = products.filter((p) => p.category_id === products.find((x) => x.id === activeId)?.category_id);
      const i = list.findIndex((p) => p.id === activeId);
      const n = list[(i + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length];
      if (n) select(n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, products, select, cartOpen, menuOpen]);

  const keyOf = (l: CartLine) => lineKey(l.productId, l.temp);
  const add = (p: Product, temp: Temp | null) => {
    const k = lineKey(p.id, temp);
    setCart((c) => (c.some((l) => keyOf(l) === k) ? c.map((l) => (keyOf(l) === k ? { ...l, qty: l.qty + 1 } : l)) : [...c, { productId: p.id, qty: 1, temp }]));
    setBagPulse((n) => n + 1);
    setToast(`${p.name}${temp ? ` (${TEMP_LABEL[temp]})` : ""} ditambahkan`);
    setTimeout(() => setToast(null), 1800);
  };

  const setQty = (key: string, qty: number) =>
    setCart((c) => (qty <= 0 ? c.filter((l) => keyOf(l) !== key) : c.map((l) => (keyOf(l) === key ? { ...l, qty: Math.min(50, qty) } : l))));
  const setNote = (key: string, note: string) => setCart((c) => c.map((l) => (keyOf(l) === key ? { ...l, note } : l)));
  // ganti suhu; kalau baris dengan suhu itu sudah ada, keduanya digabung
  const setTemp = (key: string, temp: Temp) =>
    setCart((c) => {
      const line = c.find((l) => keyOf(l) === key);
      if (!line || line.temp === temp) return c;
      const target = lineKey(line.productId, temp);
      const rest = c.filter((l) => keyOf(l) !== key);
      return rest.some((l) => keyOf(l) === target)
        ? rest.map((l) => (keyOf(l) === target ? { ...l, qty: Math.min(50, l.qty + line.qty), note: l.note || line.note } : l))
        : c.map((l) => (keyOf(l) === key ? { ...l, temp } : l));
    });

  const count = cart.reduce((s, l) => s + l.qty, 0);

  async function submit(data: Parameters<React.ComponentProps<typeof CartDrawer>["onSubmit"]>[0]) {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "qr",
          items: cart,
          customerName: data.customerName,
          customerEmail: data.customerEmail || null,
          paymentMethod: data.paymentMethod,
          note: data.note,
          orderType: data.orderType,
          tableToken: data.orderType === "dine_in" ? table?.token : null,
          tableNumber: data.orderType === "dine_in" && !table ? data.tableNumber : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) return json.error || "Gagal membuat pesanan";
      // keranjang dikosongkan di storage; state dibiarkan agar drawer tidak berkedip saat berpindah halaman
      loaded.current = false;
      localStorage.removeItem(CART_KEY);
      router.push(`/pesanan/${json.code}${table ? `?meja=${table.token}` : ""}`);
      return null;
    } catch {
      return "Koneksi bermasalah, coba lagi.";
    }
  }

  if (!shown) {
    return <div className="grid h-dvh place-items-center text-muted">Menu belum tersedia.</div>;
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* sidebar desktop */}
      <aside className="hidden w-[300px] shrink-0 border-r border-line lg:block">
        <Sidebar categories={categories} products={products} activeId={activeId!} tableNumber={table?.number ?? null} storeName={storeName} onSelect={select} />
      </aside>

      {/* sidebar mobile/tablet */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-espresso/40 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenuOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[86%] max-w-[340px] overflow-hidden shadow-2xl lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 32 }}
            >
              <Sidebar
                categories={categories}
                products={products}
                activeId={activeId!}
                tableNumber={table?.number ?? null}
                storeName={storeName}
                onSelect={select}
                onClose={() => setMenuOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="relative min-w-0 flex-1">
        <Stage
          product={shown}
          category={category}
          siblings={siblings}
          index={Math.max(0, index)}
          tableNumber={table?.number ?? null}
          cartCount={count}
          bagPulse={bagPulse}
          onSelect={select}
          onAdd={add}
          onOpenCart={() => setCartOpen(true)}
          onOpenMenu={() => setMenuOpen(true)}
          wipe={wipe}
        />
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-espresso px-5 py-3 text-sm font-medium text-cream shadow-xl"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
          >
            <Check size={16} /> {toast}
            <button className="ml-2 underline underline-offset-2" onClick={() => setCartOpen(true)}>
              Lihat
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        pricing={pricing}
        tableNumber={table?.number ?? null}
        tableNumbers={tableNumbers}
        setQty={setQty}
        setNote={setNote}
        setTemp={setTemp}
        onSubmit={submit}
      />
    </div>
  );
}
