import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { one } from "@/lib/db";
import { SESSION_COOKIE, apiError, signSession } from "@/lib/auth";
import type { Role } from "@/lib/types";

export async function POST(req: Request) {
  try {
    return await login(req);
  } catch (e) {
    return apiError(e);
  }
}

async function login(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return Response.json({ error: "Email dan password wajib diisi" }, { status: 400 });
  const u = await one<{ id: number; name: string; email: string; role: Role; password_hash: string; active: boolean }>(
    "SELECT * FROM users WHERE lower(email)=lower($1)",
    [String(email).trim()]
  );
  if (!u || !(await bcrypt.compare(String(password), u.password_hash)))
    return Response.json({ error: "Email atau password salah" }, { status: 401 });
  if (!u.active) return Response.json({ error: "Akun dinonaktifkan" }, { status: 403 });
  const token = await signSession({ id: u.id, name: u.name, email: u.email, role: u.role });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return Response.json({ ok: true, role: u.role });
}
