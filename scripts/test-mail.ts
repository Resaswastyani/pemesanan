/**
 * Uji pengiriman struk via SMTP.
 *   npm run mail:test                    → kirim ke alamat SMTP_USER sendiri
 *   npm run mail:test -- tujuan@email.com → kirim ke alamat lain
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { createTransport, explainSmtpError, fromAddress, smtpConfigured } from "../src/lib/smtp";
import { receiptEmailHtml } from "../src/lib/receipt-email";
import type { Order, StoreSettings } from "../src/lib/types";

async function main() {
  if (!smtpConfigured()) {
    console.error("✗ SMTP belum lengkap. Isi SMTP_HOST, SMTP_USER, dan SMTP_PASS di .env.local.");
    process.exit(1);
  }
  const to = process.argv[2] || process.env.SMTP_USER!.trim();
  const transport = createTransport();

  process.stdout.write(`• Menghubungi ${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 465} … `);
  await transport.verify();
  console.log("login berhasil");

  const store: StoreSettings = {
    name: "AzyCoffee",
    tagline: "Slow coffee for fast days",
    address: "Jl. Kopi Senja No. 12, Jakarta Selatan",
    phone: "0812-0000-2026",
    instagram: "@azycoffee",
    footer: "Ini email uji coba dari sistem pemesanan AzyCoffee.",
  };
  const now = new Date().toISOString();
  const order: Order = {
    id: 0,
    code: "AZY-TEST-0001",
    table_id: null,
    table_number: 5,
    customer_name: "Pelanggan Uji",
    customer_email: to,
    order_type: "dine_in",
    source: "qr",
    payment_method: "online",
    payment_status: "paid",
    status: "preparing",
    subtotal: 48000,
    tax: 4800,
    service: 0,
    total: 52800,
    cash_received: null,
    note: "",
    cashier_name: null,
    email_status: "none",
    paid_at: now,
    created_at: now,
    items: [
      { id: 1, product_id: null, name: "Kopi Susu Azy", price: 22000, qty: 1, note: "less sugar", temp: "ice" },
      { id: 2, product_id: null, name: "Butterscotch Aren Latte", price: 26000, qty: 1, note: "", temp: "hot" },
    ],
  };

  process.stdout.write(`• Mengirim struk contoh ke ${to} … `);
  const info = await transport.sendMail({
    from: fromAddress(store.name),
    to,
    subject: `[Uji] Struk ${store.name} · ${order.code}`,
    html: receiptEmailHtml(order, store),
  });
  console.log("terkirim");
  console.log(`✓ Selesai (message id ${info.messageId}). Cek inbox / folder Spam.`);
}

main().catch((e) => {
  console.log("gagal");
  console.error(`✗ ${explainSmtpError(e)}`);
  process.exit(1);
});
