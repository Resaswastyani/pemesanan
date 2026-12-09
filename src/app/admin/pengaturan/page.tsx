import { requirePage } from "@/lib/auth";
import { getPricing, getStore } from "@/lib/data";
import { smtpConfigured } from "@/lib/mail";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengaturan" };

export default async function PengaturanPage() {
  await requirePage("settings");
  const [store, pricing] = await Promise.all([getStore(), getPricing()]);
  return <SettingsForm store={store} pricing={pricing} smtp={smtpConfigured()} paymentMode={process.env.PAYMENT_MODE === "live" ? "live" : "demo"} />;
}
