import { apiError, requireApi } from "@/lib/auth";
import { getOrder } from "@/lib/orders";
import { sendReceiptEmail } from "@/lib/mail";

export async function POST(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    await requireApi("orders");
    const { code } = await params;
    const order = await getOrder(code);
    if (!order) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    const status = await sendReceiptEmail(order);
    return Response.json({ status });
  } catch (e) {
    return apiError(e);
  }
}
