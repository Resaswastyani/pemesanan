import bcrypt from "bcryptjs";
import { apiError, HttpError, requireApi } from "@/lib/auth";
import { one } from "@/lib/db";
import { manageableRoles } from "@/lib/rbac";
import type { Role } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const s = await requireApi("users");
    const { name, email, password, role } = await req.json();
    if (!manageableRoles(s.role).includes(role as Role)) throw new HttpError(403, "Anda tidak boleh membuat role ini");
    if (!name?.trim() || !email?.trim()) throw new HttpError(400, "Nama dan email wajib diisi");
    if (!password || String(password).length < 8) throw new HttpError(400, "Password minimal 8 karakter");
    const dup = await one("SELECT 1 FROM users WHERE lower(email)=lower($1)", [email.trim()]);
    if (dup) throw new HttpError(400, "Email sudah terdaftar");
    const row = await one(
      "INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role,active,created_at",
      [name.trim(), email.trim().toLowerCase(), await bcrypt.hash(String(password), 10), role]
    );
    return Response.json({ user: row });
  } catch (e) {
    return apiError(e);
  }
}
