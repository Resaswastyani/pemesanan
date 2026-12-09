import { notFound } from "next/navigation";
import Receipt from "@/components/receipt/Receipt";
import PrintButton from "./PrintButton";
import { getOrder } from "@/lib/orders";
import { getStore } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Struk" };

export default async function StrukPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ print?: string }> }) {
  const { code } = await params;
  const { print } = await searchParams;
  const [order, store] = await Promise.all([getOrder(code), getStore()]);
  if (!order) notFound();
  return (
    <div className="min-h-dvh bg-cream py-10 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-6 flex max-w-[340px] justify-between">
        <span className="label text-muted">Struk · {order.code}</span>
        <PrintButton auto={print === "1"} />
      </div>
      <Receipt order={order} store={store} />
    </div>
  );
}
