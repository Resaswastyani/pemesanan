import { headers } from "next/headers";
import { requirePage } from "@/lib/auth";
import { getTables } from "@/lib/data";
import TablesManager from "./TablesManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Meja & QR" };

export default async function MejaPage() {
  await requirePage("tables");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "http";
  const base = process.env.APP_URL && !process.env.APP_URL.includes("localhost") ? process.env.APP_URL : `${proto}://${host}`;
  return <TablesManager initial={await getTables()} baseUrl={base} />;
}
