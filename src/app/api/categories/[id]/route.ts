import { apiError, HttpError, requireApi } from "@/lib/auth";
import { one, q } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    await requireApi("menu");
    const { id } = await params;
    const { name, tagline } = await req.json();
    if (!name?.trim()) throw new HttpError(400, "Nama kategori wajib diisi");
    return Response.json({
      category: await one("UPDATE categories SET name=$2, tagline=$3 WHERE id=$1 RETURNING *", [id, name.trim(), tagline || ""]),
    });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requireApi("menu");
    const { id } = await params;
    const used = await one<{ n: number }>("SELECT COUNT(*)::int n FROM products WHERE category_id=$1", [id]);
    if (used && used.n > 0) throw new HttpError(400, "Kategori masih berisi menu. Pindahkan/hapus menunya dulu.");
    await q("DELETE FROM categories WHERE id=$1", [id]);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
