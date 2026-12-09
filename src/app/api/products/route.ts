import { apiError, requireApi } from "@/lib/auth";
import { one } from "@/lib/db";
import { getCatalog } from "@/lib/data";
import { productParams, slugify } from "@/lib/validate";

export async function GET() {
  try {
    await requireApi("pos");
    return Response.json(await getCatalog(true));
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireApi("menu");
    const b = await req.json();
    const p = productParams(b);
    const slug = `${slugify(p.name)}-${Date.now().toString(36).slice(-4)}`;
    const row = await one(
      `INSERT INTO products (category_id,name,subtitle,slug,description,price,kind,image_url,theme,visual,details,available,temps,sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,(SELECT COALESCE(MAX(sort),0)+1 FROM products)) RETURNING *`,
      [p.category_id, p.name, p.subtitle, slug, p.description, p.price, p.kind, p.image_url, p.theme, p.visual, p.details, p.available, p.temps]
    );
    return Response.json({ product: row });
  } catch (e) {
    return apiError(e);
  }
}
