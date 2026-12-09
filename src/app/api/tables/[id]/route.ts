import { randomBytes } from "crypto";
import { apiError, requireApi } from "@/lib/auth";
import { one, q } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    await requireApi("tables");
    const { id } = await params;
    const b = await req.json();
    if (b.regenerate) {
      return Response.json({
        table: await one("UPDATE dining_tables SET qr_token=$2 WHERE id=$1 RETURNING *", [id, randomBytes(6).toString("hex")]),
      });
    }
    return Response.json({
      table: await one("UPDATE dining_tables SET label=COALESCE($2,label), active=COALESCE($3,active) WHERE id=$1 RETURNING *", [
        id,
        b.label ?? null,
        typeof b.active === "boolean" ? b.active : null,
      ]),
    });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requireApi("tables");
    const { id } = await params;
    await q("DELETE FROM dining_tables WHERE id=$1", [id]);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
