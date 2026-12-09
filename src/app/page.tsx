import ShopApp from "@/components/shop/ShopApp";
import { getCatalog, getPricing, getStore, getTableByToken, getTables } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ meja?: string }> }) {
  const { meja } = await searchParams;
  const [{ categories, products }, pricing, store, table, tables] = await Promise.all([
    getCatalog(),
    getPricing(),
    getStore(),
    getTableByToken(meja),
    getTables(),
  ]);
  return (
    <ShopApp
      categories={categories}
      products={products}
      pricing={pricing}
      storeName={store.name}
      table={table ? { number: table.number, token: table.qr_token } : null}
      tableNumbers={tables.filter((t) => t.active).map((t) => t.number)}
    />
  );
}
