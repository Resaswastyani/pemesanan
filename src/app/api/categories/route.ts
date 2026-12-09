import { apiError, HttpError, requireApi } from "@/lib/auth";
import { one } from "@/lib/db";
import { slugify } from "@/lib/validate";

export async function POST(req: Request) {
  try {
    await requireApi("menu");
    const { name, tagline } = await req.json();
    if (!name?.trim()) throw new HttpError(400, "Nama kategori wajib diisi");
    const row = await one(
      `INSERT INTO categories (name,slug,tagline,sort) VALUES ($1,$2,$3,(SELECT COALESCE(MAX(sort),0)+1 FROM categories)) RETURNING *`,
      [name.trim(), `${slugify(name)}-${Date.now().toString(36).slice(-3)}`, tagline || ""]
    );
    return Response.json({ category: row });
  } catch (e) {
    return apiError(e);
  }
}
