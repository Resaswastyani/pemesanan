/** Pilihan suhu minuman (Ice / Hot). Makanan tidak punya pilihan suhu. */
export type Temp = "ice" | "hot";
export type TempOption = "both" | "ice" | "hot";

export const TEMP_LABEL: Record<Temp, string> = { ice: "Ice", hot: "Hot" };
export const TEMP_OPTION_LABEL: Record<TempOption, string> = { both: "Ice & Hot", ice: "Ice saja", hot: "Hot saja" };

type HasTemp = { kind: "drink" | "food"; temps?: TempOption | null; visual?: { cup?: "iced" | "hot" } | null };

export function tempOptions(p: HasTemp): Temp[] {
  if (p.kind !== "drink") return [];
  if (p.temps === "ice") return ["ice"];
  if (p.temps === "hot") return ["hot"];
  return ["ice", "hot"];
}

export function defaultTemp(p: HasTemp): Temp | null {
  const o = tempOptions(p);
  if (!o.length) return null;
  if (o.length === 1) return o[0];
  return p.visual?.cup === "hot" ? "hot" : "ice";
}

/** Suhu yang sah untuk produk ini; nilai lain diganti suhu bawaan produk. */
export function resolveTemp(p: HasTemp, t: unknown): Temp | null {
  const o = tempOptions(p);
  if (!o.length) return null;
  return o.includes(t as Temp) ? (t as Temp) : defaultTemp(p);
}

export const isTempOption = (v: unknown): v is TempOption => v === "both" || v === "ice" || v === "hot";

/** Kunci baris keranjang: produk yang sama dengan suhu berbeda jadi baris terpisah. */
export const lineKey = (productId: number, temp?: Temp | null) => `${productId}:${temp ?? ""}`;
