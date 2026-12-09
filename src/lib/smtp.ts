import nodemailer from "nodemailer";

/** Konfigurasi SMTP dari .env — modul polos agar bisa dipakai juga oleh skrip uji. */
export const smtpConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

export function createTransport() {
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER?.trim(),
      // App Password Google ditampilkan dengan spasi ("abcd efgh ijkl mnop") — buang spasinya
      pass: process.env.SMTP_PASS?.replace(/\s+/g, ""),
    },
    connectionTimeout: 15_000,
  });
}

export function fromAddress(storeName = "AzyCoffee") {
  const from = process.env.SMTP_FROM?.trim();
  return from || `${storeName} <${process.env.SMTP_USER?.trim()}>`;
}

/** Terjemahkan error SMTP umum menjadi petunjuk yang bisa ditindaklanjuti. */
export function explainSmtpError(e: unknown) {
  const err = e as { code?: string; responseCode?: number; message?: string };
  const msg = err?.message || String(e);
  if (err?.code === "EAUTH" || err?.responseCode === 535 || /Username and Password not accepted|Invalid login/i.test(msg))
    return "Login Gmail ditolak. Pastikan SMTP_USER adalah alamat Gmail lengkap dan SMTP_PASS adalah App Password 16 huruf (bukan password Gmail biasa), serta Verifikasi 2 Langkah aktif.";
  if (/Application-specific password required/i.test(msg))
    return "Gmail meminta App Password. Buat di https://myaccount.google.com/apppasswords lalu isi ke SMTP_PASS.";
  if (["ETIMEDOUT", "ECONNECTION", "ESOCKET", "ECONNREFUSED", "ENOTFOUND"].includes(err?.code || ""))
    return `Tidak bisa terhubung ke ${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 465}. Cek koneksi internet, firewall/antivirus, atau coba SMTP_PORT=587.`;
  return msg;
}
