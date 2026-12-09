import { requirePage } from "@/lib/auth";
import { listOrders } from "@/lib/orders";
import { smtpConfigured } from "@/lib/mail";
import OrdersBoard from "./OrdersBoard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pesanan" };

export default async function PesananPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requirePage("orders");
  const { tab } = await searchParams;
  const initialTab = tab && ["active", "unpaid", "completed", "all"].includes(tab) ? tab : "active";
  const orders = await listOrders({ status: initialTab });
  return <OrdersBoard initial={orders} initialTab={initialTab} smtpReady={smtpConfigured()} />;
}
