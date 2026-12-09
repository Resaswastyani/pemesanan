/**
 * Membuat tabel & mengisi data awal AzyCoffee.
 * Jalankan: npm run db:setup        (aman diulang, tidak menghapus data)
 *           npm run db:reset        (HAPUS semua tabel lalu buat ulang)
 */
import { config } from "dotenv";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { CATEGORIES, PRODUCTS } from "./seed-data";
import { ACCOUNTS_DOC, loadOrCreateAccounts } from "./staff-accounts";
import { loginUrls, writeStaffDoc } from "./staff-doc";

config({ path: ".env.local" });

const url = new URL(process.env.DATABASE_URL!);
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");
const pool = new Pool({ connectionString: url.toString(), ssl: true });

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('superadmin','owner','manager','kasir')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL DEFAULT '',
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price INT NOT NULL CHECK (price >= 0),
  kind TEXT NOT NULL DEFAULT 'drink' CHECK (kind IN ('drink','food')),
  image_url TEXT,
  theme JSONB NOT NULL DEFAULT '{}'::jsonb,
  visual JSONB NOT NULL DEFAULT '{}'::jsonb,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  sort INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dining_tables (
  id SERIAL PRIMARY KEY,
  number INT NOT NULL UNIQUE,
  label TEXT NOT NULL DEFAULT '',
  qr_token TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  table_id INT REFERENCES dining_tables(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  order_type TEXT NOT NULL DEFAULT 'dine_in' CHECK (order_type IN ('dine_in','take_away')),
  source TEXT NOT NULL DEFAULT 'qr' CHECK (source IN ('qr','pos')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash','online')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','refunded')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','preparing','ready','completed','cancelled')),
  subtotal INT NOT NULL,
  tax INT NOT NULL DEFAULT 0,
  service INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  cash_received INT,
  note TEXT NOT NULL DEFAULT '',
  cashier_id INT REFERENCES users(id) ON DELETE SET NULL,
  email_status TEXT NOT NULL DEFAULT 'none',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT REFERENCES products(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  price INT NOT NULL,
  qty INT NOT NULL CHECK (qty > 0),
  note TEXT NOT NULL DEFAULT ''
);

-- pilihan suhu minuman (Ice / Hot)
ALTER TABLE products ADD COLUMN IF NOT EXISTS temps TEXT NOT NULL DEFAULT 'both' CHECK (temps IN ('both','ice','hot'));
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS temp TEXT CHECK (temp IN ('ice','hot'));
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);
`;

async function main() {
  const reset = process.argv.includes("--reset");
  const client = await pool.connect();
  try {
    if (reset) {
      console.log("⚠  Menghapus semua tabel...");
      await client.query(
        "DROP TABLE IF EXISTS order_items, orders, dining_tables, products, categories, users, settings CASCADE"
      );
    }
    const hadTemps = (
      await client.query("SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='temps'")
    ).rowCount;
    await client.query(SCHEMA);
    console.log("✓ Skema siap");

    const { accounts, created } = loadOrCreateAccounts();
    if (created) await writeStaffDoc(accounts, ACCOUNTS_DOC, loginUrls());
    for (const u of accounts) {
      const hash = await bcrypt.hash(u.password, 10);
      await client.query(
        `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING`,
        [u.name, u.email, hash, u.role]
      );
    }
    console.log("✓ Pengguna awal");

    for (const [i, c] of CATEGORIES.entries()) {
      await client.query(
        `INSERT INTO categories (name,slug,tagline,sort) VALUES ($1,$2,$3,$4)
         ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, tagline=EXCLUDED.tagline, sort=EXCLUDED.sort`,
        [c.name, c.slug, c.tagline, i]
      );
    }
    const { rows: cats } = await client.query("SELECT id, slug FROM categories");
    const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));

    for (const [i, p] of PRODUCTS.entries()) {
      await client.query(
        `INSERT INTO products (category_id,name,subtitle,slug,description,price,kind,image_url,theme,visual,details,sort,temps)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (slug) DO NOTHING`,
        [
          catId[p.category],
          p.name,
          p.subtitle,
          p.slug,
          p.description,
          p.price,
          p.kind,
          p.image_url ?? null,
          JSON.stringify(p.theme),
          JSON.stringify(p.visual ?? {}),
          JSON.stringify(p.details),
          i,
          p.temps ?? "both",
        ]
      );
    }
    // Database lama: isi foto yang masih kosong & pindahkan makanan ke kategori barunya,
    // tanpa menimpa perubahan yang dibuat admin.
    for (const p of PRODUCTS) {
      if (p.image_url)
        await client.query("UPDATE products SET image_url=$2 WHERE slug=$1 AND (image_url IS NULL OR image_url='')", [p.slug, p.image_url]);
      // kolom suhu baru saja ditambahkan: isi sesuai seed sekali saja
      if (!hadTemps && p.temps && p.temps !== "both")
        await client.query("UPDATE products SET temps=$2 WHERE slug=$1", [p.slug, p.temps]);
      if (p.category !== "makanan")
        await client.query("UPDATE products SET category_id=$2 WHERE slug=$1 AND category_id=$3", [p.slug, catId[p.category], catId["makanan"]]);
    }
    console.log(`✓ ${PRODUCTS.length} menu`);

    for (let n = 1; n <= 12; n++) {
      await client.query(
        `INSERT INTO dining_tables (number,label,qr_token) VALUES ($1,$2,$3) ON CONFLICT (number) DO NOTHING`,
        [n, n <= 8 ? "Indoor" : "Outdoor", randomBytes(6).toString("hex")]
      );
    }
    console.log("✓ 12 meja + QR token");

    const defaults: Record<string, unknown> = {
      store: {
        name: "AzyCoffee",
        tagline: "Slow coffee for fast days",
        address: "Jl. Kopi Senja No. 12, Jakarta Selatan",
        phone: "0812-0000-2026",
        instagram: "@azycoffee",
        footer: "Terima kasih telah singgah. Sampai jumpa lagi ☕",
      },
      pricing: { tax_rate: 10, service_rate: 0 },
    };
    for (const [k, v] of Object.entries(defaults)) {
      await client.query(`INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING`, [
        k,
        JSON.stringify(v),
      ]);
    }
    console.log("✓ Pengaturan toko");
    console.log("\nSelesai. Akun login ada di private/akun-staff.json & private/Akun-Staff-AzyCoffee.docx (tidak ikut git).");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
