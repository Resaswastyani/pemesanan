import "server-only";
import { Pool, type QueryResultRow } from "pg";

declare global {
  var __azyPool: Pool | undefined;
}

function makePool() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL belum diatur (.env.local / environment variables).");
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("channel_binding");
  return new Pool({ connectionString: url.toString(), ssl: true, max: 8, idleTimeoutMillis: 300_000, connectionTimeoutMillis: 15_000, keepAlive: true });
}

export const pool = globalThis.__azyPool ?? makePool();
if (process.env.NODE_ENV !== "production") globalThis.__azyPool = pool;

export async function q<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function one<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
