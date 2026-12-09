import "server-only";
import { q } from "./db";
import { getStore } from "./data";
import { receiptEmailHtml } from "./receipt-email";
import { createTransport, explainSmtpError, fromAddress, smtpConfigured } from "./smtp";
import type { Order } from "./types";

export { smtpConfigured, receiptEmailHtml };

export type EmailResult = { status: "sent" | "not_configured" | "failed" | "no_email"; error?: string };

export async function sendReceiptEmail(o: Order): Promise<EmailResult> {
  if (!o.customer_email) return { status: "no_email" };
  let status: "sent" | "not_configured" | "failed";
  let error: string | undefined;
  if (!smtpConfigured()) {
    console.warn(`[mail] SMTP belum dikonfigurasi, struk ${o.code} untuk ${o.customer_email} tidak terkirim.`);
    status = "not_configured";
  } else {
    try {
      const store = await getStore();
      await createTransport().sendMail({
        from: fromAddress(store.name),
        to: o.customer_email,
        subject: `Struk ${store.name} · ${o.code}`,
        html: receiptEmailHtml(o, store),
      });
      status = "sent";
    } catch (e) {
      error = explainSmtpError(e);
      console.error(`[mail] gagal kirim struk ${o.code}: ${error}`);
      status = "failed";
    }
  }
  await q("UPDATE orders SET email_status=$2 WHERE code=$1", [o.code, status]);
  return { status, error };
}
