import type { Temp, TempOption } from "./temp";

export type Role = "superadmin" | "owner" | "manager" | "kasir";

export type Theme = { bg: string; fg: string; accent: string; liquid: string; word: string; particle: string };
export type Layer = { c: string; h: number };
export type Visual = { cup?: "iced" | "hot"; layers?: Layer[]; topping?: string; body?: string; sleeve?: string };
export type Details = { kcal: number; caffeine: number; sugar: string; size: string; notes: string; mood: string };

export type Category = { id: number; name: string; slug: string; tagline: string; sort: number };

export type Product = {
  id: number;
  category_id: number;
  name: string;
  subtitle: string;
  slug: string;
  description: string;
  price: number;
  kind: "drink" | "food";
  /** pilihan suhu minuman */
  temps: TempOption;
  image_url: string | null;
  theme: Theme;
  visual: Visual;
  details: Details;
  available: boolean;
  sort: number;
};

export type DiningTable = { id: number; number: number; label: string; qr_token: string; active: boolean };

export type OrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export type OrderItem = { id: number; product_id: number | null; name: string; price: number; qty: number; note: string; temp: Temp | null };

export type Order = {
  id: number;
  code: string;
  table_id: number | null;
  table_number: number | null;
  customer_name: string;
  customer_email: string | null;
  order_type: "dine_in" | "take_away";
  source: "qr" | "pos";
  payment_method: "cash" | "online";
  payment_status: PaymentStatus;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  service: number;
  total: number;
  cash_received: number | null;
  note: string;
  cashier_name: string | null;
  email_status: string;
  paid_at: string | null;
  created_at: string;
  items: OrderItem[];
};

export type StoreSettings = {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  instagram: string;
  footer: string;
};
export type PricingSettings = { tax_rate: number; service_rate: number };

export type CartLine = { productId: number; qty: number; note?: string; temp?: Temp | null };
