"use client";
import { useState } from "react";
import { rupiah } from "@/lib/format";

export const SERIES = { cash: "#B5651D", online: "#1F8A70" } as const;

/** Bar chart vertikal satu seri (pendapatan per hari) dengan tooltip hover. */
// batas atas sumbu yang "bulat" (1, 1,5, 2, 2,5, 5 × 10^n) dan label ringkas (rb, jt, M)
const niceCeil = (v: number) => {
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  return (f <= 1 ? 1 : f <= 1.5 ? 1.5 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
};
const compact = (n: number) => {
  const fmt = (x: number) => x.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (n >= 1e9) return `${fmt(n / 1e9)} M`;
  if (n >= 1e6) return `${fmt(n / 1e6)} jt`;
  if (n >= 1e3) return `${fmt(n / 1e3)} rb`;
  return String(n);
};

export function RevenueBars({ data }: { data: { label: string; full: string; value: number; orders: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = niceCeil(Math.max(max, 50000));
  const ticks = [0, 0.5, 1].map((t) => t * nice);
  return (
    <div className="relative">
      <div className="relative flex h-56 gap-[2px] pl-12">
        {/* grid */}
        {ticks.map((t) => (
          <div key={t} className="pointer-events-none absolute left-12 right-0 border-t border-line" style={{ bottom: `${(t / nice) * 100}%` }}>
            <span className="absolute -left-12 -translate-y-1/2 font-mono text-[10px] text-muted">{compact(t)}</span>
          </div>
        ))}
        {data.map((d, i) => (
          <div
            key={i}
            className="relative flex flex-1 cursor-default items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div
              className="w-full rounded-t-[4px] transition-opacity"
              style={{ height: `${(d.value / nice) * 100}%`, minHeight: d.value ? 3 : 0, background: SERIES.cash, opacity: hover === null || hover === i ? 1 : 0.45 }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-xl bg-espresso px-3 py-2 text-xs text-cream shadow-lg">
                <div className="font-semibold">{d.full}</div>
                <div>{rupiah(d.value)}</div>
                <div className="opacity-70">{d.orders} pesanan</div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[2px] pl-12">
        {data.map((d, i) => (
          <div key={i} className="flex-1 truncate text-center font-mono text-[10px] text-muted">
            {data.length > 14 && i % 3 !== 0 ? "" : d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Bar horizontal satu seri dengan label langsung. */
export function HBars({ data, unit = "", currency = false }: { data: { label: string; value: number; sub?: string }[]; unit?: string; currency?: boolean }) {
  const format = (v: number) => (currency ? rupiah(v) : `${v}${unit ? " " + unit : ""}`);
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <div className="py-8 text-center text-sm text-muted">Belum ada data</div>;
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label}: ${format(d.value)}${d.sub ? ` · ${d.sub}` : ""}`}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="truncate font-medium">{d.label}</span>
            <span className="font-mono text-xs text-muted">{format(d.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-cream">
            <div className="h-full rounded-full transition-all group-hover:brightness-110" style={{ width: `${(d.value / max) * 100}%`, background: SERIES.cash }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Perbandingan dua metode bayar: bar bertumpuk + legend + label langsung. */
export function MethodSplit({ cash, online }: { cash: number; online: number }) {
  const total = cash + online || 1;
  const items = [
    { k: "Bayar di kasir", v: cash, c: SERIES.cash },
    { k: "Online", v: online, c: SERIES.online },
  ];
  return (
    <div>
      <div className="flex h-4 gap-[2px] overflow-hidden rounded-full">
        {items.map((i) => (i.v > 0 ? <div key={i.k} title={`${i.k}: ${rupiah(i.v)}`} style={{ width: `${(i.v / total) * 100}%`, background: i.c }} /> : null))}
        {cash + online === 0 && <div className="w-full bg-cream" />}
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((i) => (
          <li key={i.k} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.c }} />
              {i.k}
            </span>
            <span className="font-mono text-xs">
              {rupiah(i.v)} · {Math.round((i.v / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
