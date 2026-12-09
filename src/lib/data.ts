import "server-only";
import { q, one } from "./db";
import type { Category, DiningTable, PricingSettings, Product, StoreSettings } from "./types";

export async function getCatalog(includeUnavailable = false) {
  const [categories, products] = await Promise.all([
    q<Category>("SELECT * FROM categories ORDER BY sort, id"),
    q<Product>(
      `SELECT * FROM products ${includeUnavailable ? "" : "WHERE available = TRUE"} ORDER BY sort, id`
    ),
  ]);
  return { categories, products };
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await one<{ value: T }>("SELECT value FROM settings WHERE key=$1", [key]);
  return row ? { ...fallback, ...row.value } : fallback;
}

export const DEFAULT_STORE: StoreSettings = {
  name: "AzyCoffee",
  tagline: "Slow coffee for fast days",
  address: "",
  phone: "",
  instagram: "@azycoffee",
  footer: "Terima kasih telah singgah ☕",
};
export const DEFAULT_PRICING: PricingSettings = { tax_rate: 10, service_rate: 0 };

export const getStore = () => getSetting("store", DEFAULT_STORE);
export const getPricing = () => getSetting("pricing", DEFAULT_PRICING);

export async function getTableByToken(token: string | undefined | null) {
  if (!token) return null;
  return one<DiningTable>("SELECT * FROM dining_tables WHERE qr_token=$1 AND active=TRUE", [token]);
}

export async function getTables() {
  return q<DiningTable>("SELECT * FROM dining_tables ORDER BY number");
}
