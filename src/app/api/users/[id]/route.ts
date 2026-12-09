import bcrypt from "bcryptjs";
import { apiError, HttpError, requireApi } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { manageableRoles } from "@/lib/rbac";
import type { Role } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

async function guard(id: string) {
  const s = await requireApi("users");
  const target = await one<{ id: number; role: Role }>("SELECT id, role FROM users WHERE id=$1", [id]);
  if (!target) throw new HttpError(404, "Pengguna tidak ditemukan");
  if (!manageableRoles(s.role).includes(target.role)) throw new HttpError(403, "Anda tidak boleh mengubah pengguna ini");
  return { s, target };
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const { s, target } = await guard(id);
    const b = await req.json();
    if (b.role && !manageableRoles(s.role).includes(b.role)) throw new HttpError(403, "Role tidak diizinkan");
    if (target.id === s.id && b.active === false) throw new HttpError(400, "Tidak bisa menonaktifkan akun sendiri");
    if (b.password && String(b.password).length < 8) throw new HttpError(400, "Password minimal 8 karakter");
    const row = await one(
      `UPDATE users SET name=COALESCE($2,name), role=COALESCE($3,role), active=COALESCE($4,active),
         password_hash=COALESCE($5,password_hash) WHERE id=$1 RETURNING id,name,email,role,active,created_at`,
      [
        id,
        b.name?.trim() || null,
        b.role || null,
        typeof b.active === "boolean" ? b.active : null,
        b.password ? await bcrypt.hash(String(b.password), 10) : null,
      ]
    );
    return Response.json({ user: row });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const { s, target } = await guard(id);
    if (target.id === s.id) throw new HttpError(400, "Tidak bisa menghapus akun sendiri");
    await q("DELETE FROM users WHERE id=$1", [id]);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
