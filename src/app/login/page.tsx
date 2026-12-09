"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";
import Logo from "@/components/brand/Logo";
import Cup from "@/components/brand/Cup";
import PasswordInput from "@/components/PasswordInput";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    let j: { ok?: boolean; role?: string; error?: string } = {};
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      j = await r.json().catch(() => ({ error: `Server error (${r.status}). Coba lagi sebentar.` }));
      if (!r.ok) throw new Error(j.error || "Gagal masuk");
    } catch (err) {
      setBusy(false);
      return setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "Tidak bisa terhubung ke server. Periksa koneksi internet.");
    }
    const next = new URLSearchParams(window.location.search).get("next");
    window.location.href = next?.startsWith("/admin") ? next : j.role === "kasir" ? "/admin/kasir" : "/admin";
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-[#F1E4D3] lg:block">
        <div className="font-display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center text-[22vw] font-black leading-none text-espresso/[.07]">azy</div>
        <motion.div className="absolute inset-x-0 bottom-[16%] top-[10%] flex justify-center" initial={{ y: -80, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 60, damping: 12 }}>
          <div className="bob aspect-[300/540] h-full">
            <Cup visual={{ cup: "iced", layers: [{ c: "#F4EADB", h: 0.12 }, { c: "#A26B45", h: 0.4 }, { c: "#E9DCC8", h: 0.3 }, { c: "#5A3420", h: 0.18 }], topping: "foam" }} className="h-full w-full" />
          </div>
        </motion.div>
        <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-b from-[#8C5A3A] to-[#5e3a24]" />
        <div className="absolute bottom-8 left-10 text-cream">
          <div className="label opacity-70">Staff area</div>
          <div className="font-display text-3xl font-black">Slow coffee, <i className="font-medium">fast service.</i></div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <motion.form onSubmit={submit} className="w-full max-w-sm" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Logo className="mb-10" />
          <h1 className="font-display text-4xl font-black">Masuk</h1>
          <p className="mt-1 text-muted">Untuk kasir, manager, owner & super admin.</p>
          <label className="mt-8 block">
            <span className="label text-muted">Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-caramel/40" />
          </label>
          <label className="mt-4 block">
            <span className="label text-muted">Password</span>
            <div className="mt-1"><PasswordInput required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-caramel/40" /></div>
          </label>
          {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}
          <button disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-4 font-semibold text-cream transition hover:bg-roast disabled:opacity-60">
            {busy ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />} Masuk
          </button>
          <Link href="/" className="label mt-6 block text-center text-muted hover:text-espresso">
            ← Kembali ke menu
          </Link>
        </motion.form>
      </div>
    </div>
  );
}
