import { HttpError } from "./auth";
import { isTempOption } from "./temp";

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").slice(0, 40) || "menu";

const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function productParams(b: Record<string, any>) {
  const name = String(b.name || "").trim();
  const price = Math.round(Number(b.price));
  const category_id = Number(b.category_id);
  if (!name) throw new HttpError(400, "Nama menu wajib diisi");
  if (!Number.isFinite(price) || price < 0) throw new HttpError(400, "Harga tidak valid");
  if (!category_id) throw new HttpError(400, "Pilih kategori");
  const t = b.theme || {};
  const d = b.details || {};
  const theme = {
    bg: hex(t.bg, "#F1E4D3"),
    fg: hex(t.fg, "#3A2216"),
    accent: hex(t.accent, "#B5713E"),
    liquid: hex(t.liquid, "#8C5A3A"),
    word: String(t.word || name.split(" ")[0]).slice(0, 12),
    particle: String(t.particle || "beans"),
  };
  const details = {
    kcal: Number(d.kcal) || 0,
    caffeine: Math.min(100, Math.max(0, Number(d.caffeine) || 0)),
    sugar: String(d.sugar || ""),
    size: String(d.size || ""),
    notes: String(d.notes || ""),
    mood: String(d.mood || ""),
  };
  const kind = b.kind === "food" ? "food" : "drink";
  return {
    name,
    price,
    category_id,
    kind,
    temps: kind === "drink" && isTempOption(b.temps) ? b.temps : "both",
    subtitle: String(b.subtitle || "").slice(0, 60),
    description: String(b.description || "").slice(0, 400),
    image_url: b.image_url ? String(b.image_url).trim() : null,
    theme: JSON.stringify(theme),
    visual: JSON.stringify(b.visual || {}),
    details: JSON.stringify(details),
    available: b.available !== false,
  };
}
