"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Eye, FileDown, FileSpreadsheet, Loader2, Printer, X } from "lucide-react";
import ReportDocument from "./ReportDocument";
import { periodText, type ReportData } from "@/lib/report-types";

type Busy = null | "pdf" | "xlsx";

/** Tombol pratinjau, cetak, unduh Excel & PDF untuk halaman laporan. */
export default function ReportActions({ data }: { data: ReportData }) {
  const [preview, setPreview] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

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

  async function run(kind: Exclude<Busy, null>) {
    setBusy(kind);
    setError(null);
    try {
      const mod = await import("@/lib/report-export");
      await (kind === "pdf" ? mod.downloadPdf(data) : mod.downloadExcel(data));
    } catch (e) {
      console.error(e);
      setError("Gagal membuat file. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  const btn = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50";
  const actions = (dark = false) => (
    <>
      <button onClick={() => setPrinting(true)} className={`${btn} ${dark ? "bg-white/10 text-cream hover:bg-white/20" : "bg-white text-espresso hover:bg-cream"}`}>
        <Printer size={15} /> Cetak
      </button>
      <button onClick={() => run("xlsx")} disabled={!!busy} className={`${btn} ${dark ? "bg-white/10 text-cream hover:bg-white/20" : "bg-white text-espresso hover:bg-cream"}`}>
        {busy === "xlsx" ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />} Excel
      </button>
      <button onClick={() => run("pdf")} disabled={!!busy} className={`${btn} ${dark ? "bg-caramel text-white hover:brightness-110" : "bg-espresso text-cream hover:brightness-110"}`}>
        {busy === "pdf" ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />} PDF
      </button>
    </>
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setPreview(true)} className={`${btn} bg-white text-espresso hover:bg-cream`}>
          <Eye size={15} /> Pratinjau
        </button>
        {actions()}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <AnimatePresence>
        {preview && (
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
        createPortal(
          <div className="report-print-root">
            <ReportDocument data={data} />
          </div>,
          document.body
        )}
    </>
  );
}
