import { apiError, requireApi } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { productParams } from "@/lib/validate";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    await requireApi("menu");
    const { id } = await params;
    const b = await req.json();
    if (Object.keys(b).length === 1 && "available" in b) {
      const row = await one("UPDATE products SET available=$2 WHERE id=$1 RETURNING *", [id, !!b.available]);
      return Response.json({ product: row });
    }
    const p = productParams(b);
    const row = await one(
      `UPDATE products SET category_id=$2,name=$3,subtitle=$4,description=$5,price=$6,kind=$7,image_url=$8,
         theme=$9,visual=$10,details=$11,available=$12,temps=$13 WHERE id=$1 RETURNING *`,
      [id, p.category_id, p.name, p.subtitle, p.description, p.price, p.kind, p.image_url, p.theme, p.visual, p.details, p.available, p.temps]
    );
    return Response.json({ product: row });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requireApi("menu");
    const { id } = await params;
    await q("DELETE FROM products WHERE id=$1", [id]);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
