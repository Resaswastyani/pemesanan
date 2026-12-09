"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Plus, Printer, RefreshCw, Trash2, Download, ExternalLink } from "lucide-react";
import { Monogram, Wordmark } from "@/components/brand/Logo";
import { Btn, Field, Modal, PageHeader, api, inputCls } from "@/components/admin/ui";
import type { DiningTable } from "@/lib/types";

function QrImg({ url }: { url: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 480, errorCorrectionLevel: "M", color: { dark: "#2B1A12", light: "#FFFFFF" } }).then(setSrc);
  }, [url]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="QR meja" className="aspect-square w-full" /> : <div className="skeleton aspect-square w-full rounded-xl" />;
}

export default function TablesManager({ initial, baseUrl }: { initial: DiningTable[]; baseUrl: string }) {
  const [tables, setTables] = useState(initial);
  const [add, setAdd] = useState<{ number: string; label: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const urlFor = (t: DiningTable) => `${baseUrl}/?meja=${t.qr_token}`;

  async function create() {
    if (!add) return;
    setErr(null);
    try {
      const { table } = await api<{ table: DiningTable }>("/api/tables", "POST", add);
      setTables((ts) => [...ts, table].sort((a, b) => a.number - b.number));
      setAdd(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  async function patch(t: DiningTable, body: Record<string, unknown>) {
    const { table } = await api<{ table: DiningTable }>(`/api/tables/${t.id}`, "PATCH", body);
    setTables((ts) => ts.map((x) => (x.id === t.id ? table : x)));
  }
  async function remove(t: DiningTable) {
    if (!confirm(`Hapus meja ${t.number}? QR lama tidak akan berlaku.`)) return;
    await api(`/api/tables/${t.id}`, "DELETE");
    setTables((ts) => ts.filter((x) => x.id !== t.id));
  }
  async function download(t: DiningTable) {
    const src = await QRCode.toDataURL(urlFor(t), { margin: 2, width: 1024, color: { dark: "#2B1A12", light: "#FFFFFF" } });
    const a = document.createElement("a");
    a.href = src;
    a.download = `azycoffee-meja-${t.number}.png`;
    a.click();
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader title="Meja & QR" subtitle="Tempel QR di meja, pelanggan scan untuk pesan">
          <Btn variant="light" onClick={() => window.print()}>
            <Printer size={15} /> Cetak semua QR
          </Btn>
          <Btn onClick={() => { setErr(null); setAdd({ number: String((tables.at(-1)?.number ?? 0) + 1), label: "" }); }}>
            <Plus size={15} /> Tambah meja
          </Btn>
        </PageHeader>
        {baseUrl.includes("localhost") && (
          <div className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            QR saat ini mengarah ke <b>{baseUrl}</b>, jadi hanya bisa dibuka dari komputer ini. Isi <code>APP_URL</code> di <code>.env.local</code> dengan domain/IP publik agar bisa di-scan dari HP.
          </div>
        )}
      </div>

      <div className="print-sheet grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 print:grid-cols-3 print:gap-6">
        {tables.map((t) => (
          <div key={t.id} className={`qr-card rounded-3xl border border-line bg-white p-5 text-center ${t.active ? "" : "opacity-50"}`}>
            <div className="flex items-center justify-center gap-2 text-espresso">
              <Monogram className="h-7 w-7" />
              <Wordmark className="text-lg" />
            </div>
            <div className="mx-auto mt-3 max-w-[200px] rounded-2xl border border-line p-2">
              <QrImg url={urlFor(t)} />
            </div>
            <div className="label mt-3 text-muted">Scan untuk pesan</div>
            <div className="font-display text-4xl font-black">Meja {t.number}</div>
            {t.label && <div className="text-xs text-muted">{t.label}</div>}
            <div className="no-print mt-4 flex justify-center gap-1">
              <button onClick={() => download(t)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" title="Unduh PNG" aria-label="Unduh PNG"><Download size={14} /></button>
              <a href={urlFor(t)} target="_blank" className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" title="Buka link" aria-label="Buka link"><ExternalLink size={14} /></a>
              <button onClick={() => confirm("Buat QR baru? QR lama tidak berlaku lagi.") && patch(t, { regenerate: true })} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" title="Buat ulang QR" aria-label="Buat ulang QR"><RefreshCw size={14} /></button>
              <button onClick={() => patch(t, { active: !t.active })} className="rounded-full px-2 text-xs font-semibold hover:bg-cream">{t.active ? "Nonaktifkan" : "Aktifkan"}</button>
              <button onClick={() => remove(t)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-red-50 hover:text-red-600" title="Hapus" aria-label="Hapus"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!add} onClose={() => setAdd(null)} title="Tambah meja">
        {add && (
          <div className="space-y-3">
            <Field label="Nomor meja"><input type="number" min={1} value={add.number} onChange={(e) => setAdd({ ...add, number: e.target.value })} className={inputCls} /></Field>
            <Field label="Area (opsional)"><input value={add.label} onChange={(e) => setAdd({ ...add, label: e.target.value })} placeholder="Indoor / Outdoor / Lantai 2" className={inputCls} /></Field>
            {err && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
            <Btn onClick={create} className="w-full">Simpan</Btn>
          </div>
        )}
      </Modal>
    </div>
  );
}
