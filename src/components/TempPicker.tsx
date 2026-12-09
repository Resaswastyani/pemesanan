"use client";
import { Flame, Snowflake } from "lucide-react";
import { TEMP_LABEL, type Temp } from "@/lib/temp";

const ICON = { ice: Snowflake, hot: Flame } as const;

type Tone = "stage" | "light";

/** Pilihan Ice / Hot. Dengan satu pilihan saja, tampil sebagai label (tidak bisa diklik). */
export function TempToggle({
  options,
  value,
  onChange,
  tone = "light",
  size = "md",
  compact = false,
  className = "",
}: {
  options: Temp[];
  value: Temp | null;
  onChange: (t: Temp) => void;
  tone?: Tone;
  size?: "sm" | "md";
  /** di layar sempit (< 430px) hanya ikon */
  compact?: boolean;
  className?: string;
}) {
  if (!options.length) return null;
  const wrap = tone === "stage" ? "bg-black/10 ring-1 ring-current/15 backdrop-blur-sm" : "bg-cream ring-1 ring-line";
  const pad = size === "sm" ? "h-6 px-2 text-[11px] gap-1" : `h-9 text-xs gap-1.5 ${compact ? "px-2.5 min-[430px]:px-3" : "px-3"}`;
  const icon = size === "sm" ? 11 : 14;
  return (
    <div role="radiogroup" aria-label="Suhu minuman" className={`inline-flex shrink-0 items-center rounded-full p-0.5 ${wrap} ${className}`}>
      {options.map((t) => {
        const Icon = ICON[t];
        const active = value === t;
        const single = options.length === 1;
        const on = t === "ice" ? "bg-sky-50 text-sky-800" : "bg-orange-50 text-orange-800";
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={single}
            title={single ? `Hanya tersedia ${TEMP_LABEL[t]}` : TEMP_LABEL[t]}
            onClick={() => onChange(t)}
            className={`inline-flex items-center rounded-full font-semibold transition-colors ${pad} ${
              active ? `${on} shadow-sm` : tone === "stage" ? "opacity-70 hover:opacity-100" : "text-muted hover:text-espresso"
            } disabled:cursor-default`}
          >
            <Icon size={icon} strokeWidth={2.4} />
            <span className={compact ? "max-[429px]:sr-only" : ""}>{TEMP_LABEL[t]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Label kecil suhu untuk daftar pesanan, struk di layar, dsb. */
export function TempBadge({ temp, className = "" }: { temp: Temp | null | undefined; className?: string }) {
  if (!temp) return null;
  const Icon = ICON[temp];
  const tone = temp === "ice" ? "bg-sky-100 text-sky-800" : "bg-orange-100 text-orange-800";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-px align-middle text-[10px] font-bold uppercase tracking-wide ${tone} ${className}`}>
      <Icon size={10} strokeWidth={2.6} />
      {TEMP_LABEL[temp]}
    </span>
  );
}
