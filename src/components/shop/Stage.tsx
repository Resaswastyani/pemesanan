"use client";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Menu, Plus, ShoppingBag } from "lucide-react";
import ProductVisual from "@/components/brand/ProductVisual";
import { luminance } from "@/components/brand/Cup";
import { rupiah } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import Particles from "./Particles";
import Gauge from "./Gauge";

const EASE = [0.16, 1, 0.3, 1] as const;

function Wave({ color, className = "", opacity = 1 }: { color: string; className?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 2400 120" preserveAspectRatio="none" className={`h-full w-[200%] ${className}`} style={{ opacity }}>
      <path
        d="M0 60 Q 150 10 300 60 T 600 60 T 900 60 T 1200 60 T 1500 60 T 1800 60 T 2100 60 T 2400 60 V120 H0 Z"
        fill={color}
      />
    </svg>
  );
}

function SplitText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <span className={`inline-block ${className}`} aria-label={text}>
      {text.split(" ").map((word, wi, arr) => (
        <span key={wi} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          {word.split("").map((ch, ci) => (
            <motion.span
              key={ci}
              className="inline-block"
              initial={{ y: "110%", rotate: 8 }}
              animate={{ y: "0%", rotate: 0 }}
              transition={{ duration: 0.9, ease: EASE, delay: delay + (wi * 4 + ci) * 0.025 }}
            >
              {ch}
            </motion.span>
          ))}
          {wi < arr.length - 1 && <span>&nbsp;</span>}
        </span>
      ))}
    </span>
  );
}

type Props = {
  product: Product;
  category: Category | undefined;
  siblings: Product[];
  index: number;
  tableNumber: number | null;
  cartCount: number;
  bagPulse: number;
  onSelect: (p: Product) => void;
  onAdd: (p: Product) => void;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  wipe: { key: number; color: string } | null;
};

export default function Stage({ product, category, siblings, index, tableNumber, cartCount, bagPulse, onSelect, onAdd, onOpenCart, onOpenMenu, wipe }: Props) {
  const t = product.theme;
  const d = product.details;
  const floorDark = luminance(t.liquid) < 0.18;
  const floorText = floorDark ? "#FBF4EA" : t.fg;
  const isFood = product.kind === "food";
  const prev = siblings[(index - 1 + siblings.length) % siblings.length];
  const next = siblings[(index + 1) % siblings.length];

  return (
    <section
      className="@container relative h-dvh w-full overflow-hidden transition-colors duration-[900ms]"
      style={{ background: `radial-gradient(120% 90% at 50% 35%, ${t.bg} 0%, ${t.bg} 45%, color-mix(in srgb, ${t.bg} 82%, ${t.accent}) 100%)`, color: t.fg }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") onSelect(next);
        if (e.key === "ArrowLeft") onSelect(prev);
      }}
      tabIndex={-1}
    >
      {/* ── top bar ── */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-3">
          <button onClick={onOpenMenu} className="grid h-10 w-10 place-items-center rounded-full border border-current/20 backdrop-blur lg:hidden" aria-label="Buka menu">
            <Menu size={18} />
          </button>
          <span className="label hidden opacity-70 sm:inline">{category?.tagline}</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="label rounded-full border border-current/20 px-3 py-2 backdrop-blur-sm">
            {tableNumber ? `Meja ${String(tableNumber).padStart(2, "0")}` : "Take away"}
          </span>
          <motion.button
            key={bagPulse}
            initial={{ scale: bagPulse ? 1.25 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 12 }}
            onClick={onOpenCart}
            className="flex items-center gap-2 rounded-full bg-white/80 py-1.5 pl-4 pr-1.5 text-sm font-semibold text-espresso shadow-sm backdrop-blur"
          >
            <ShoppingBag size={16} /> Pesanan
            <span className="grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-xs font-bold text-white" style={{ background: t.fg }}>
              {cartCount}
            </span>
          </motion.button>
        </div>
      </header>

      {/* ── ghost word ── */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={product.id + "-word"}
          className="font-display pointer-events-none absolute inset-x-0 top-[34%] z-0 -translate-y-1/2 select-none whitespace-nowrap text-center font-black leading-none sm:top-[44%]"
          style={{ fontSize: "clamp(110px, 24vw, 420px)", color: t.fg, opacity: 0.08 }}
          initial={{ x: "18%", opacity: 0 }}
          animate={{ x: "0%", opacity: 0.08 }}
          exit={{ x: "-18%", opacity: 0 }}
          transition={{ duration: 1.2, ease: EASE }}
        >
          {t.word}
        </motion.div>
      </AnimatePresence>

      {/* ── kiri: judul & info ── */}
      <div className="absolute left-4 right-4 top-[72px] z-20 sm:left-8 sm:right-auto sm:top-24 sm:max-w-[400px]">
        <AnimatePresence mode="wait">
          <motion.div key={product.id} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
            <motion.div className="label mb-2 flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} transition={{ delay: 0.3 }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.accent }} />
              N°{String(index + 1).padStart(2, "0")} <span className="opacity-50">/ {String(siblings.length).padStart(2, "0")}</span> — {category?.name}
            </motion.div>
            <h1 className="font-display text-[44px] font-black leading-[0.92] tracking-tight sm:text-6xl @5xl:text-7xl">
              <SplitText text={product.name} delay={0.25} />
            </h1>
            <div className="font-display mt-1 text-2xl italic opacity-90 sm:text-3xl @5xl:text-4xl">
              <SplitText text={product.subtitle} delay={0.45} />
            </div>

            <motion.div
              className="mt-3 flex flex-wrap gap-1.5 md:hidden"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              {[`${d.kcal} kcal`, isFood ? d.size : `Kafein ${d.caffeine}%`, isFood ? d.mood : d.size].filter(Boolean).map((c) => (
                <span key={c} className="label rounded-full border border-current/15 bg-white/40 px-2.5 py-1 backdrop-blur">{c}</span>
              ))}
            </motion.div>
            <motion.dl
              className="mt-5 hidden overflow-hidden rounded-2xl border border-white/50 bg-white/35 text-xs shadow-[0_8px_30px_rgba(0,0,0,.06)] backdrop-blur-md sm:block"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8, ease: EASE }}
            >
              {[
                ["Komposisi", d.notes],
                [isFood ? "Porsi" : "Gula", isFood ? d.size : d.sugar],
                [isFood ? "Gula" : "Ukuran", isFood ? d.sugar : d.size],
                ["Mood", d.mood],
              ].map(([k, v], i) => (
                <div key={k} className={`grid grid-cols-[96px_1fr] gap-3 px-4 py-2.5 ${i ? "border-t border-current/10" : ""}`}>
                  <dt className="label self-center opacity-60">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </motion.dl>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── kanan: kalori & gauge ── */}
      <div className="absolute right-8 top-24 z-20 hidden flex-col items-end md:flex">
        <AnimatePresence mode="wait">
          <motion.div key={product.id} className="flex flex-col items-end" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <span className="label opacity-60">per {isFood ? "porsi" : "cup"}</span>
            <motion.div className="font-display flex items-baseline gap-1 leading-none" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.9, ease: EASE }}>
              <span className="text-6xl font-black @5xl:text-7xl">{d.kcal}</span>
              <span className="text-2xl italic">kcal</span>
            </motion.div>
            <div className="mt-8">
              <Gauge value={d.caffeine} color={t.accent} label={isFood ? "Energi" : "Kafein"} />
            </div>
            <span className="label mt-2 opacity-50">{isFood ? `${d.caffeine}% intensitas` : `${d.caffeine}% kekuatan kopi`}</span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── partikel ── */}
      <div className="absolute inset-0 z-[5]">
        <Particles type={t.particle} color={t.accent} burstKey={product.id} />
      </div>

      {/* ── produk ── */}
      <div className="absolute inset-x-0 bottom-[25%] top-[30%] z-10 flex items-end justify-center sm:bottom-[22%] sm:top-[16%] @5xl:bottom-[19%]">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={product.id}
            className={`relative ${isFood ? "aspect-square w-[min(86vw,46vh)] self-center sm:w-[min(64vw,52vh,540px)]" : "h-full aspect-[300/540]"}`}
            initial={{ y: "-70%", opacity: 0, rotate: -14, scale: 0.85 }}
            animate={{ y: "0%", opacity: 1, rotate: 0, scale: 1 }}
            exit={{ y: "35%", opacity: 0, rotate: 10, scale: 0.9, transition: { duration: 0.45, ease: "easeIn" } }}
            transition={{ type: "spring", stiffness: 70, damping: 13, delay: 0.25 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) onSelect(next);
              else if (info.offset.x > 60) onSelect(prev);
            }}
          >
            <div className={`bob h-full w-full ${isFood ? "[--r:-4deg]" : ""}`}>
              <ProductVisual product={product} className={`h-full w-full ${isFood ? "animate-[spin_60s_linear_infinite]" : ""}`} />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── lantai cairan ── */}
      <div className="absolute inset-x-0 bottom-0 z-[12] h-[27%] sm:h-[24%] @5xl:h-[21%]">
        <div className="absolute -top-8 left-0 h-12 w-full overflow-hidden">
          <div className="wave-x-slow h-full">
            <Wave color={t.liquid} opacity={0.45} />
          </div>
        </div>
        <div className="absolute -top-5 left-0 h-10 w-full overflow-hidden">
          <div className="wave-x h-full">
            <Wave color={t.liquid} />
          </div>
        </div>
        <div className="absolute inset-0 transition-colors duration-[900ms]" style={{ background: `linear-gradient(180deg, ${t.liquid} 0%, color-mix(in srgb, ${t.liquid} 75%, #000) 100%)` }} />
        {/* gelembung */}
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className="bubble absolute bottom-0 rounded-full bg-white/50"
            style={{ left: `${8 + i * 9}%`, width: 3 + (i % 3) * 2, height: 3 + (i % 3) * 2, animationDuration: `${3 + (i % 4)}s`, animationDelay: `${i * 0.4}s` }}
          />
        ))}

        {/* bawah: deskripsi / selector / harga */}
        <div className="relative z-10 flex h-full flex-col justify-end gap-3 px-4 pb-4 sm:px-8 sm:pb-6 @5xl:grid @5xl:grid-cols-[1fr_auto_1fr] @5xl:items-end @5xl:gap-6" style={{ color: floorText }}>
          <AnimatePresence mode="wait">
            <motion.p
              key={product.id}
              className="hidden max-w-xs text-sm leading-relaxed @5xl:block"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 0.92, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              {product.description}
              <span className="label mt-3 block opacity-70">● Scan · pilih · nikmati</span>
            </motion.p>
          </AnimatePresence>

          {/* selector */}
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            <button onClick={() => onSelect(prev)} className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-current/30 sm:grid" aria-label="Sebelumnya">
              <ChevronLeft size={16} />
            </button>
            <div className="no-scroll flex max-w-[calc(100vw-2rem)] gap-1 overflow-x-auto rounded-full bg-white/15 px-2 py-1.5 backdrop-blur-md sm:max-w-[420px]">
              {siblings.map((s) => {
                const active = s.id === product.id;
                return (
                  <button key={s.id} onClick={() => onSelect(s)} className="group relative flex w-14 shrink-0 flex-col items-center sm:w-16" aria-label={s.name}>
                    <span
                      className={`absolute top-1 h-10 w-10 rounded-full transition-all duration-500 sm:h-12 sm:w-12 ${active ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
                      style={{ background: s.theme.accent, boxShadow: `0 0 24px ${s.theme.accent}` }}
                    />
                    <span className={`relative block h-12 transition-transform duration-500 sm:h-14 ${active ? "-translate-y-1 scale-110" : "group-hover:-translate-y-0.5"} ${s.kind === "food" ? "w-12" : "w-8"}`}>
                      <ProductVisual product={s} className="h-full w-full" />
                    </span>
                    <span className={`label mt-0.5 max-w-full truncate !text-[8px] ${active ? "opacity-100" : "opacity-60"}`}>{s.name.split(" ")[0]}</span>
                  </button>
                );
              })}
            </div>
            <button onClick={() => onSelect(next)} className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-current/30 sm:grid" aria-label="Berikutnya">
              <ChevronRight size={16} />
            </button>
          </div>

          {/* harga + tambah */}
          <div className="flex items-center justify-between gap-3 @5xl:justify-end">
            <div className="text-left @5xl:text-right">
              <div className="label opacity-70">{d.size}</div>
              <div className="font-display text-2xl font-black leading-none sm:text-3xl">{rupiah(product.price)}</div>
            </div>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onAdd(product)}
              className="flex items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-semibold text-espresso shadow-lg"
            >
              Tambah
              <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: t.accent }}>
                <Plus size={18} />
              </span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* ── transisi gelombang (liquid wipe) ── */}
      <AnimatePresence>
        {wipe && (
          <motion.div
            key={wipe.key}
            className="pointer-events-none absolute inset-x-0 z-40 h-[130%]"
            initial={{ top: "105%" }}
            animate={{ top: ["105%", "-15%", "-15%", "-140%"] }}
            transition={{ duration: 1.3, times: [0, 0.4, 0.52, 1], ease: [0.65, 0, 0.35, 1] }}
          >
            <div className="absolute -top-10 left-0 h-12 w-full overflow-hidden">
              <div className="wave-x h-full" style={{ animationDuration: "1.4s" }}>
                <Wave color={wipe.color} />
              </div>
            </div>
            <div className="absolute inset-0" style={{ background: wipe.color }} />
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-white/40"
                style={{ left: `${(i * 37) % 100}%`, top: `${10 + ((i * 23) % 70)}%`, width: 4 + (i % 4) * 4, height: 4 + (i % 4) * 4 }}
              />
            ))}
            <div className="absolute -bottom-10 left-0 h-12 w-full rotate-180 overflow-hidden">
              <div className="wave-x-slow h-full" style={{ animationDuration: "2s" }}>
                <Wave color={wipe.color} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
