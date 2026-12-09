"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Menu, Plus, ShoppingBag } from "lucide-react";
import ProductVisual from "@/components/brand/ProductVisual";
import { luminance } from "@/components/brand/Cup";
import { rupiah } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { defaultTemp, tempOptions, type Temp } from "@/lib/temp";
import { TempToggle } from "@/components/TempPicker";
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
  onAdd: (p: Product, temp: Temp | null) => void;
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
  // pilihan suhu diingat per menu selama halaman terbuka
  const [temps, setTemps] = useState<Record<number, Temp>>({});
  const opts = tempOptions(product);
  const temp = temps[product.id] ?? defaultTemp(product);

  return (
    <section
      className="@container relative flex h-dvh w-full flex-col overflow-hidden transition-colors duration-[900ms]"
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
          className="font-display pointer-events-none absolute inset-x-0 top-[40%] z-0 -translate-y-1/2 select-none whitespace-nowrap text-center font-black leading-none sm:top-[42%]"
          style={{ fontSize: "clamp(110px, min(24vw, 46vh), 420px)", color: t.fg, opacity: 0.08 }}
          initial={{ x: "18%", opacity: 0 }}
          animate={{ x: "0%", opacity: 0.08 }}
          exit={{ x: "-18%", opacity: 0 }}
          transition={{ duration: 1.2, ease: EASE }}
        >
          {t.word}
        </motion.div>
      </AnimatePresence>

      {/* ── kiri: judul & info ── */}
      <div className="absolute left-4 right-4 top-[72px] z-20 sm:left-8 sm:right-auto sm:top-[clamp(72px,13dvh,104px)] sm:max-w-[min(400px,38cqw)]">
        <AnimatePresence mode="wait">
          <motion.div key={product.id} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
            <motion.div className="label mb-2 flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} transition={{ delay: 0.3 }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.accent }} />
              N°{String(index + 1).padStart(2, "0")} <span className="opacity-50">dari {String(siblings.length).padStart(2, "0")}</span> <span className="opacity-50">·</span> {category?.name}
            </motion.div>
            <h1 className="font-display font-black leading-[0.92] tracking-tight" style={{ fontSize: "clamp(38px, min(5.6vw, 9.5vh), 88px)" }}>
              <SplitText text={product.name} delay={0.25} />
            </h1>
            <div className="font-display mt-1 italic opacity-90" style={{ fontSize: "clamp(20px, min(2.8vw, 5vh), 40px)" }}>
              <SplitText text={product.subtitle} delay={0.45} />
            </div>

            <motion.div
              className="mt-3 flex flex-wrap gap-1.5 md:hidden md:[@media(max-height:620px)]:flex"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              {[`${d.kcal} kcal`, isFood ? d.size : `Kafein ${d.caffeine}%`, isFood ? d.mood : d.size].filter(Boolean).map((c) => (
                <span key={c} className="label rounded-full border border-current/15 bg-white/40 px-2.5 py-1 backdrop-blur">{c}</span>
              ))}
            </motion.div>
            <motion.dl
              className="mt-[clamp(12px,2.5dvh,20px)] hidden overflow-hidden rounded-2xl border border-white/50 bg-white/35 text-xs shadow-[0_8px_30px_rgba(0,0,0,.06)] backdrop-blur-md sm:block [@media(max-height:620px)]:!hidden"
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
                <div key={k} className={`grid grid-cols-[96px_1fr] gap-3 px-4 py-[clamp(6px,1.3dvh,10px)] ${i ? "border-t border-current/10" : ""}`}>
                  <dt className="label self-center opacity-60">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </motion.dl>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── kanan: kalori & gauge ── */}
      <div className="absolute right-8 top-[clamp(72px,13dvh,104px)] z-20 hidden flex-col items-end md:flex">
        <AnimatePresence mode="wait">
          <motion.div key={product.id} className="flex flex-col items-end" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <span className="label opacity-60">per {isFood ? "porsi" : "cup"}</span>
            <motion.div className="font-display flex items-baseline gap-1 leading-none" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.9, ease: EASE }}>
              <span className="font-black" style={{ fontSize: "clamp(40px, min(5vw, 9vh), 80px)" }}>{d.kcal}</span>
              <span className="italic" style={{ fontSize: "clamp(18px, min(1.8vw, 3.4vh), 26px)" }}>kcal</span>
            </motion.div>
            <div className="mt-[clamp(10px,3.5dvh,32px)] [@media(max-height:480px)]:hidden">
              <Gauge value={d.caffeine} color={t.accent} label={isFood ? "Energi" : "Kafein"} />
            </div>
            <span className="label mt-2 opacity-50 [@media(max-height:480px)]:hidden">{isFood ? `${d.caffeine}% intensitas` : `${d.caffeine}% kekuatan kopi`}</span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── partikel ── */}
      <div className="absolute inset-0 z-[5]">
        <Particles type={t.particle} color={t.accent} burstKey={product.id} />
      </div>

      {/* ── produk ── */}
      <div className="relative z-10 -mb-6 flex min-h-0 flex-1 items-end justify-center pt-[clamp(220px,34dvh,300px)] sm:pt-[clamp(64px,12dvh,110px)] sm:portrait:pt-[clamp(300px,42dvh,440px)]">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={product.id}
            className={`relative ${isFood ? "aspect-square max-h-full w-[min(86vw,44dvh)] self-center sm:w-[min(50cqw,56dvh,540px)]" : "h-full max-h-[720px] aspect-[300/540]"}`}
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
      <div className="relative z-[12] shrink-0">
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
        <div className="relative z-10 flex min-h-[clamp(130px,19dvh,190px)] flex-col justify-end gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 sm:px-8 sm:pb-5 [@media(max-height:520px)]:min-h-0 [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:items-center [@media(max-height:520px)]:justify-between [@media(max-height:520px)]:pb-3 [@media(max-height:520px)]:pt-5 @5xl:grid @5xl:grid-cols-[1fr_auto_1fr] @5xl:items-end @5xl:gap-6" style={{ color: floorText }}>
          <AnimatePresence mode="wait">
            <motion.p
              key={product.id}
              className="hidden max-w-xs text-sm leading-relaxed @5xl:col-start-1 @5xl:block [@media(max-height:760px)]:!hidden"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 0.92, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              <span className="line-clamp-3">{product.description}</span>
              <span className="label mt-3 block opacity-70">● Scan · pilih · nikmati</span>
            </motion.p>
          </AnimatePresence>

          {/* selector */}
          <div className="flex items-center justify-center gap-1 sm:gap-2 @5xl:col-start-2">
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
          <div className="flex items-center justify-between gap-2 sm:gap-3 @5xl:col-start-3 @5xl:justify-end">
            <div className="text-left @5xl:text-right">
              <div className="label opacity-70">{d.size}</div>
              <div className="font-display text-2xl font-black leading-none sm:text-3xl">{rupiah(product.price)}</div>
            </div>
            {opts.length > 0 && (
              <TempToggle tone="stage" compact options={opts} value={temp} onChange={(v) => setTemps((m) => ({ ...m, [product.id]: v }))} className="ml-auto @5xl:ml-0" />
            )}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onAdd(product, temp)}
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
