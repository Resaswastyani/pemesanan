"use client";
import { useState } from "react";
import { Check, Mail, CreditCard } from "lucide-react";
import { Badge, Btn, Card, Field, PageHeader, api, inputCls } from "@/components/admin/ui";
import type { PricingSettings, StoreSettings } from "@/lib/types";

export default function SettingsForm({ store: s0, pricing: p0, smtp, paymentMode }: { store: StoreSettings; pricing: PricingSettings; smtp: boolean; paymentMode: string }) {
  const [store, setStore] = useState(s0);
  const [pricing, setPricing] = useState(p0);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setState("saving");
    setErr(null);
    try {
      await api("/api/settings", "PUT", { store, pricing });
      setState("saved");
      setTimeout(() => setState("idle"), 2000);
    } catch (e) {
      setErr((e as Error).message);
      setState("idle");
    }
  }
  const S = (k: keyof StoreSettings, label: string) => (
    <Field label={label}>
      <input value={store[k]} onChange={(e) => setStore({ ...store, [k]: e.target.value })} className={inputCls} />
    </Field>
  );

  return (
    <div className="max-w-4xl">
      <PageHeader title="Pengaturan" subtitle="Identitas toko, pajak & integrasi">
        <Btn onClick={save} disabled={state === "saving"}>
          {state === "saved" ? <><Check size={15} /> Tersimpan</> : state === "saving" ? "Menyimpan…" : "Simpan perubahan"}
        </Btn>
      </PageHeader>
      {err && <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
      <div className="grid gap-6">
        <Card>
          <h2 className="font-display mb-4 text-xl font-bold">Identitas toko (tampil di struk)</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {S("name", "Nama toko")}
            {S("tagline", "Tagline")}
            {S("address", "Alamat")}
            {S("phone", "Telepon")}
            {S("instagram", "Instagram")}
            {S("footer", "Pesan penutup struk")}
          </div>
        </Card>
        <Card>
          <h2 className="font-display mb-4 text-xl font-bold">Pajak & service</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Pajak (%)"><input type="number" min={0} max={30} step={0.5} value={pricing.tax_rate} onChange={(e) => setPricing({ ...pricing, tax_rate: Number(e.target.value) })} className={inputCls} /></Field>
            <Field label="Service charge (%)"><input type="number" min={0} max={30} step={0.5} value={pricing.service_rate} onChange={(e) => setPricing({ ...pricing, service_rate: Number(e.target.value) })} className={inputCls} /></Field>
          </div>
        </Card>
        <div className="grid gap-6 sm:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between"><h2 className="font-display flex items-center gap-2 text-xl font-bold"><Mail size={18} /> Email struk</h2><Badge tone={smtp ? "green" : "amber"}>{smtp ? "Aktif" : "Belum diatur"}</Badge></div>
            <p className="mt-2 text-sm text-muted">Isi <code>SMTP_HOST</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code> di <code>.env.local</code> (mis. Gmail + App Password, Resend, Mailtrap), lalu restart server.</p>
          </Card>
          <Card>
            <div className="flex items-center justify-between"><h2 className="font-display flex items-center gap-2 text-xl font-bold"><CreditCard size={18} /> Pembayaran online</h2><Badge tone={paymentMode === "live" ? "green" : "amber"}>{paymentMode === "live" ? "Live" : "Mode demo"}</Badge></div>
            <p className="mt-2 text-sm text-muted">Mode demo menampilkan QRIS simulasi + tombol “sudah bayar”. Untuk transaksi asli, hubungkan payment gateway (Midtrans/Xendit) dan set <code>PAYMENT_MODE=live</code>.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
