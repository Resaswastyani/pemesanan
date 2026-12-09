import { notFound } from "next/navigation";
import type { Metadata } from "next";
import OrderTracker from "./OrderTracker";
import { getOrder } from "@/lib/orders";
import { getStore } from "@/lib/data";
import { smtpConfigured } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Status pesanan" };

export default async function PesananPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ meja?: string }> }) {
  const { code } = await params;
  const { meja } = await searchParams;
  const [order, store] = await Promise.all([getOrder(code), getStore()]);
  if (!order) notFound();
  return (
    <OrderTracker
      initial={order}
      store={store}
      backHref={meja ? `/?meja=${meja}` : "/"}
      demoPayment={process.env.PAYMENT_MODE !== "live"}
      smtpReady={smtpConfigured()}
    />
  );
}
