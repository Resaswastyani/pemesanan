import { getOrder, markPaid } from "@/lib/orders";
import { sendReceiptEmail } from "@/lib/mail";

/**
 * MODE DEMO: mensimulasikan callback payment gateway (QRIS / e-wallet).
 * Untuk produksi, ganti dengan webhook Midtrans/Xendit yang memverifikasi signature.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (process.env.PAYMENT_MODE === "live")
    return Response.json({ error: "Simulasi pembayaran dinonaktifkan" }, { status: 403 });
  const { code } = await params;
  const order = await getOrder(code);
  if (!order) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  if (order.payment_method !== "online") return Response.json({ error: "Bukan pesanan online" }, { status: 400 });
  if (order.payment_status !== "paid") {
    await markPaid(code);
    const fresh = (await getOrder(code))!;
    const email = await sendReceiptEmail(fresh);
    return Response.json({ order: { ...fresh, email_status: email.status } });
  }
  return Response.json({ order });
}
