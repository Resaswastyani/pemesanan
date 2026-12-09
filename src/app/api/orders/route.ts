import { apiError, getSession, requireApi } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { createOrder, listOrders } from "@/lib/orders";
import { getTableByToken } from "@/lib/data";
import { one } from "@/lib/db";
import { getOrder } from "@/lib/orders";
import { sendReceiptEmail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const session = await getSession();
    const isPos = body.source === "pos";
    if (isPos && !can(session?.role, "pos")) return Response.json({ error: "Akses kasir diperlukan" }, { status: 403 });

    let tableId: number | null = null;
    if (isPos) tableId = body.tableId ? Number(body.tableId) : null;
    else if (body.tableToken) tableId = (await getTableByToken(body.tableToken))?.id ?? null;
    else if (body.tableNumber) tableId = (await one<{ id: number }>('SELECT id FROM dining_tables WHERE number=$1 AND active=TRUE', [Number(body.tableNumber)]))?.id ?? null;
    if (body.orderType !== 'take_away' && !isPos && !tableId) return Response.json({ error: 'Meja tidak valid' }, { status: 400 });

    const code = await createOrder({
      items: body.items,
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      tableId,
      orderType: body.orderType,
      paymentMethod: body.paymentMethod === "online" ? "online" : "cash",
      note: body.note,
      source: isPos ? "pos" : "qr",
      cashierId: isPos ? session!.id : null,
      paidNow: isPos && body.paidNow === true,
      cashReceived: isPos && body.cashReceived != null ? Number(body.cashReceived) : null,
    });
    // struk email untuk transaksi online yang langsung lunas di kasir
    if (isPos && body.paidNow === true && body.paymentMethod === "online" && body.customerEmail) {
      const o = await getOrder(code);
      if (o) await sendReceiptEmail(o);
    }
    return Response.json({ code });
  } catch (e) {
    if (e instanceof Error && !("status" in e)) return Response.json({ error: e.message }, { status: 400 });
    return apiError(e);
  }
}

export async function GET(req: Request) {
  try {
    await requireApi("orders");
    const sp = new URL(req.url).searchParams;
    const orders = await listOrders({
      status: sp.get("status") || undefined,
      date: sp.get("date") || undefined,
      search: sp.get("q") || undefined,
      limit: Number(sp.get("limit") || 100),
    });
    return Response.json({ orders });
  } catch (e) {
    return apiError(e);
  }
}
