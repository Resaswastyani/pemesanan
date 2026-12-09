import { randomBytes } from "crypto";
import { apiError, HttpError, requireApi } from "@/lib/auth";
import { one } from "@/lib/db";

export async function POST(req: Request) {
  try {
    await requireApi("tables");
    const { number, label } = await req.json();
    const n = Number(number);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Nomor meja tidak valid");
    const exists = await one("SELECT 1 FROM dining_tables WHERE number=$1", [n]);
    if (exists) throw new HttpError(400, `Meja ${n} sudah ada`);
    const row = await one("INSERT INTO dining_tables (number,label,qr_token) VALUES ($1,$2,$3) RETURNING *", [
      n,
      label || "",
      randomBytes(6).toString("hex"),
    ]);
    return Response.json({ table: row });
  } catch (e) {
    return apiError(e);
  }
}
