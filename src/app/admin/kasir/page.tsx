import { requirePage } from "@/lib/auth";
import { getCatalog, getPricing, getTables } from "@/lib/data";
import Pos from "./Pos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kasir" };

export default async function KasirPage() {
  await requirePage("pos");
  const [{ categories, products }, pricing, tables] = await Promise.all([getCatalog(), getPricing(), getTables()]);
  return <Pos categories={categories} products={products} pricing={pricing} tables={tables.filter((t) => t.active)} />;
}
