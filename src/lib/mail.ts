import "server-only";
import nodemailer from "nodemailer";
import { q } from "./db";
import { getStore } from "./data";
import { dateTime, rupiah, METHOD_LABEL } from "./format";
import type { Order, StoreSettings } from "./types";

export const smtpConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function receiptEmailHtml(o: Order, store: StoreSettings) {
  const url = `${process.env.APP_URL || "http://localhost:3000"}/pesanan/${o.code}`;
  const rows = o.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px dashed #e4d8c8">${esc(i.name)}<div style="color:#8a7462;font-size:12px">${i.qty} × ${rupiah(i.price)}${i.note ? " · " + esc(i.note) : ""}</div></td>
        <td style="padding:8px 0;border-bottom:1px dashed #e4d8c8;text-align:right;white-space:nowrap">${rupiah(i.price * i.qty)}</td>
      </tr>`
    )
    .join("");
  const line = (k: string, v: string, bold = false) =>
    `<tr><td style="padding:3px 0;${bold ? "font-weight:700;font-size:16px" : "color:#6b5646"}">${k}</td><td style="padding:3px 0;text-align:right;${bold ? "font-weight:700;font-size:16px" : ""}">${v}</td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#f1e7da;font-family:Helvetica,Arial,sans-serif;color:#2b1a12">
  <div style="max-width:440px;margin:24px auto;background:#fffaf3;border-radius:18px;overflow:hidden;box-shadow:0 10px 40px rgba(43,26,18,.12)">
    <div style="background:#2b1a12;color:#f3e9dc;padding:28px 28px 22px;text-align:center">
      <div style="font-family:Georgia,serif;font-size:28px;letter-spacing:.5px"><i>azy</i><b>coffee</b></div>
      <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;opacity:.7;margin-top:6px">${esc(store.tagline)}</div>
    </div>
    <div style="padding:24px 28px">
      <div style="text-align:center;margin-bottom:18px">
        <div style="display:inline-block;background:#e6f4ea;color:#1e7a3c;font-size:12px;font-weight:700;padding:5px 12px;border-radius:99px;letter-spacing:1px">PEMBAYARAN BERHASIL</div>
        <div style="font-size:13px;color:#8a7462;margin-top:10px">Halo ${esc(o.customer_name)}, ini struk pesananmu.</div>
      </div>
      <table style="width:100%;font-size:13px;border-collapse:collapse;margin-bottom:10px">
        ${line("No. Pesanan", `<b>${o.code}</b>`)}
        ${line("Tanggal", dateTime(o.created_at))}
        ${line("Meja", o.table_number ? `#${o.table_number}` : o.order_type === "take_away" ? "Take away" : "-")}
        ${line("Pembayaran", METHOD_LABEL[o.payment_method])}
      </table>
      <table style="width:100%;font-size:14px;border-collapse:collapse;margin:8px 0 14px">${rows}</table>
      <table style="width:100%;font-size:14px;border-collapse:collapse">
        ${line("Subtotal", rupiah(o.subtotal))}
        ${o.service ? line("Service", rupiah(o.service)) : ""}
        ${line("Pajak", rupiah(o.tax))}
        ${line("Total", rupiah(o.total), true)}
      </table>
      <div style="text-align:center;margin-top:24px">
        <a href="${url}" style="display:inline-block;background:#2b1a12;color:#f3e9dc;text-decoration:none;padding:12px 22px;border-radius:99px;font-size:13px;font-weight:700">Lihat status pesanan</a>
      </div>
    </div>
    <div style="border-top:1px dashed #e4d8c8;padding:18px 28px;text-align:center;font-size:12px;color:#8a7462;line-height:1.6">
      ${esc(store.name)} · ${esc(store.address)}<br/>${esc(store.footer)}
    </div>
  </div></body></html>`;
}

export async function sendReceiptEmail(o: Order): Promise<"sent" | "not_configured" | "failed" | "no_email"> {
  if (!o.customer_email) return "no_email";
  let status: "sent" | "not_configured" | "failed";
  if (!smtpConfigured()) {
    console.warn(`[mail] SMTP belum dikonfigurasi — struk ${o.code} untuk ${o.customer_email} tidak terkirim.`);
    status = "not_configured";
  } else {
    try {
      const store = await getStore();
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: o.customer_email,
        subject: `Struk ${store.name} · ${o.code}`,
        html: receiptEmailHtml(o, store),
      });
      status = "sent";
    } catch (e) {
      console.error("[mail] gagal kirim:", e);
      status = "failed";
    }
  }
  await q("UPDATE orders SET email_status=$2 WHERE code=$1", [o.code, status]);
  return status;
}
