import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { can, type Permission } from "./rbac";
import type { Role } from "./types";

export const SESSION_COOKIE = "azy_session";

export type Session = { id: number; name: string; email: string; role: Role };

const secret = () => {
  if (!process.env.AUTH_SECRET && process.env.NODE_ENV === "production") throw new Error("Server belum dikonfigurasi: AUTH_SECRET belum diatur di environment variables.");
  return new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");
};

export async function signSession(s: Session) {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { id: Number(payload.id), name: String(payload.name), email: String(payload.email), role: payload.role as Role };
  } catch {
    return null;
  }
}

export async function getSession() {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

/** Untuk halaman: redirect jika belum login / tidak berhak. */
export async function requirePage(perm: Permission) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!can(s.role, perm)) redirect("/admin?denied=1");
  return s;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Untuk API: lempar error 401/403. */
export async function requireApi(perm: Permission) {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Silakan login terlebih dahulu");
  if (!can(s.role, perm)) throw new HttpError(403, "Anda tidak memiliki akses");
  return s;
}

export function apiError(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: e instanceof Error ? e.message : "Terjadi kesalahan" }, { status: 500 });
}
