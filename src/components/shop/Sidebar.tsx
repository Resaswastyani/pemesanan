"use client";
import { motion } from "motion/react";
import { X, ScanLine, LogIn } from "lucide-react";
import Link from "next/link";
import Logo from "@/components/brand/Logo";
import ProductVisual from "@/components/brand/ProductVisual";
import { rupiahShort } from "@/lib/format";
import type { Category, Product } from "@/lib/types";

type Props = {
  categories: Category[];
  products: Product[];
  activeId: number;
  tableNumber: number | null;
  storeName: string;
  onSelect: (p: Product) => void;
  onClose?: () => void;
};

export default function Sidebar({ categories, products, activeId, tableNumber, onSelect, onClose }: Props) {
  const active = products.find((p) => p.id === activeId);
  return (
    <div className="flex h-full flex-col bg-paper text-espresso">
      <div className="flex items-center justify-between px-6 pb-4 pt-6">
        <Logo />
        {onClose && (
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Tutup menu">
            <X size={16} />
          </button>
        )}
      </div>

      <div className="mx-6 mb-4 flex items-center gap-3 rounded-2xl bg-espresso px-4 py-3 text-cream">
        <ScanLine size={18} className="shrink-0 opacity-80" />
        <div className="leading-tight">
          <div className="label opacity-60">{tableNumber ? "Kamu duduk di" : "Mode pesan"}</div>
          <div className="text-sm font-semibold">{tableNumber ? `Meja ${String(tableNumber).padStart(2, "0")}` : "Take away / ambil di kasir"}</div>
        </div>
      </div>

      <nav className="thin-scroll flex-1 overflow-y-auto px-3 pb-6">
        {categories.map((c) => {
          const items = products.filter((p) => p.category_id === c.id);
          if (!items.length) return null;
          const isActiveCat = active?.category_id === c.id;
          return (
            <div key={c.id} className="mb-3">
              <div className="flex items-baseline justify-between px-3 py-2">
                <span className={`font-display text-lg font-bold ${isActiveCat ? "" : "opacity-70"}`}>{c.name}</span>
                <span className="label opacity-50">{String(items.length).padStart(2, "0")}</span>
              </div>
              <ul>
                {items.map((p) => {
                  const on = p.id === activeId;
                  return (
                    <li key={p.id}>
                      <button
                        onClick={() => {
                          onSelect(p);
                          onClose?.();
                        }}
                        className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${on ? "" : "hover:bg-espresso/[.04]"}`}
                      >
                        {on && (
                          <motion.span layoutId="side-active" className="absolute inset-0 rounded-xl" style={{ background: `${p.theme.accent}22` }} transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                        )}
                        <span className={`relative h-10 shrink-0 ${p.kind === "food" ? "w-10" : "w-6"}`}>
                          <ProductVisual product={p} className="h-full w-full" />
                        </span>
                        <span className="relative min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{p.name}</span>
                          <span className="font-display block truncate text-xs italic text-muted">{p.subtitle}</span>
                        </span>
                        <span className="relative font-mono text-xs font-bold" style={{ color: on ? p.theme.accent : undefined }}>
                          {rupiahShort(p.price)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line px-6 py-4">
        <Link href="/login" className="label flex items-center gap-2 text-muted hover:text-espresso">
          <LogIn size={13} /> Staff login
        </Link>
      </div>
    </div>
  );
}
