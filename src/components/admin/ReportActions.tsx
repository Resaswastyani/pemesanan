"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Eye, FileDown, FileSpreadsheet, Loader2, Printer, X } from "lucide-react";
import ReportDocument from "./ReportDocument";
import { periodText, type ReportData } from "@/lib/report-types";

type Kind = "preview" | "print" | "pdf" | "xlsx";
const FRESH_MS = 120_000;

/**
 * Tombol pratinjau, cetak, unduh Excel & PDF untuk halaman laporan.
 * Data lengkap (termasuk semua transaksi) baru diambil saat salah satu tombol ditekan.
 */
export default function ReportActions({ days, label }: { days: number; label: string }) {
  const [cache, setCache] = useState<{ days: number; at: number; data: ReportData } | null>(null);
  const [preview, setPreview] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const data = cache?.days === days ? cache.data : null;

  // cetak: render salinan dokumen langsung di <body>, lalu buka dialog cetak
  useEffect(() => {
    if (!printing) return;
    const html = document.documentElement;
    html.classList.add("printing-report");
    const done = () => {
      html.classList.remove("printing-report");
      setPrinting(false);
    };
    window.addEventListener("afterprint", done, { once: true });
    const t = setTimeout(() => window.print(), 60);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", done);
      html.classList.remove("printing-report");
    };
  }, [printing]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPreview(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);

  async function load(): Promise<ReportData> {
    if (cache && cache.days === days && Date.now() - cache.at < FRESH_MS) return cache.data;
    const r = await fetch(`/api/reports?d=${days}`, { cache: "no-store" });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error(j?.error || `Server error (${r.status}). Coba lagi.`);
    setCache({ days, at: Date.now(), data: j });
    return j;
  }

  async function act(kind: Kind) {
    setBusy(kind);
    setError(null);
    try {
      const d = await load();
      if (kind === "preview") setPreview(true);
      else if (kind === "print") setPrinting(true);
      else {
        const mod = await import("@/lib/report-export");
        await (kind === "pdf" ? mod.downloadPdf(d) : mod.downloadExcel(d));
      }
    } catch (e) {
      console.error(e);
      setError(e instanceof Error && e.message ? e.message : "Gagal menyiapkan laporan. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }
  const icon = (k: Kind, Icon: typeof Eye) => (busy === k ? <Loader2 size={15} className="animate-spin" /> : <Icon size={15} />);

  const btn = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50";
  const actions = (dark = false) => (
    <>
      <button onClick={() => act("print")} disabled={!!busy} className={`${btn} ${dark ? "bg-white/10 text-cream hover:bg-white/20" : "bg-white text-espresso hover:bg-cream"}`}>
        {icon("print", Printer)} Cetak
      </button>
      <button onClick={() => act("xlsx")} disabled={!!busy} className={`${btn} ${dark ? "bg-white/10 text-cream hover:bg-white/20" : "bg-white text-espresso hover:bg-cream"}`}>
        {icon("xlsx", FileSpreadsheet)} Excel
      </button>
      <button onClick={() => act("pdf")} disabled={!!busy} className={`${btn} ${dark ? "bg-caramel text-white hover:brightness-110" : "bg-espresso text-cream hover:brightness-110"}`}>
        {icon("pdf", FileDown)} PDF
      </button>
    </>
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => act("preview")} disabled={!!busy} title={`Laporan ${label}`} className={`${btn} bg-white text-espresso hover:bg-cream`}>
          {icon("preview", Eye)} Pratinjau
        </button>
        {actions()}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <AnimatePresence>
        {preview && data && (
          <motion.div className="no-print fixed inset-0 z-50 flex flex-col bg-espresso/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-cream sm:px-6">
              <div>
                <div className="font-display text-lg font-bold">Pratinjau laporan</div>
                <div className="text-xs opacity-70">{periodText(data.period)} · A4</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {actions(true)}
                <button onClick={() => setPreview(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Tutup pratinjau">
                  <X size={17} />
                </button>
              </div>
            </div>
            <div className="thin-scroll flex-1 overflow-auto px-3 pb-8 sm:px-6">
              <motion.div className="mx-auto w-fit min-w-0 max-w-full shadow-2xl" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
                <div className="w-[210mm] max-w-full">
                  <ReportDocument data={data} />
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {printing &&
        data &&
        createPortal(
          <div className="report-print-root">
            <ReportDocument data={data} />
          </div>,
          document.body
        )}
    </>
  );
}
