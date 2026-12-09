import { requirePage } from "@/lib/auth";
import { getCatalog } from "@/lib/data";
import MenuManager from "./MenuManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Menu" };

export default async function MenuPage() {
  await requirePage("menu");
  const { categories, products } = await getCatalog(true);
  return <MenuManager initialCategories={categories} initialProducts={products} />;
}
