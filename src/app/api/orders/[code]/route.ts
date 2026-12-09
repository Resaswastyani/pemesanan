import { apiError, requireApi } from "@/lib/auth";
import { getOrder, markPaid, setStatus } from "@/lib/orders";
import { sendReceiptEmail } from "@/lib/mail";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { code } = await params;
  const order = await getOrder(code);
  if (!order) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  return Response.json({ order });
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const s = await requireApi("orders");
    const { code } = await params;
    const body = await req.json();
    if (body.action === "pay") {
      await markPaid(code, {
        cashierId: s.id,
        cashReceived: body.cashReceived != null && body.cashReceived !== "" ? Number(body.cashReceived) : null,
      });
      const paid = await getOrder(code);
      if (paid?.payment_method === "online" && paid.customer_email && paid.email_status !== "sent") await sendReceiptEmail(paid);
    } else if (body.status) {
      await setStatus(code, body.status);
    }
    return Response.json({ order: await getOrder(code) });
  } catch (e) {
    if (e instanceof Error && !("status" in e)) return Response.json({ error: e.message }, { status: 400 });
    return apiError(e);
  }
}
