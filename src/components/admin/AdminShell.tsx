"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { LayoutDashboard, ShoppingCart, ClipboardList, Coffee, QrCode, BarChart3, Users, Settings, LogOut, Menu, X, ExternalLink } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { can, ROLE_LABEL, type Permission } from "@/lib/rbac";
import type { Role } from "@/lib/types";

const NAV: { href: string; label: string; icon: typeof Coffee; perm: Permission }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, perm: "dashboard" },
  { href: "/admin/kasir", label: "Kasir (POS)", icon: ShoppingCart, perm: "pos" },
  { href: "/admin/pesanan", label: "Pesanan", icon: ClipboardList, perm: "orders" },
  { href: "/admin/menu", label: "Menu", icon: Coffee, perm: "menu" },
  { href: "/admin/meja", label: "Meja & QR", icon: QrCode, perm: "tables" },
  { href: "/admin/laporan", label: "Laporan", icon: BarChart3, perm: "reports" },
  { href: "/admin/pengguna", label: "Pengguna", icon: Users, perm: "users" },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings, perm: "settings" },
];

function Nav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav className="space-y-1">
      {NAV.filter((n) => can(role, n.perm)).map((n) => {
        const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
        return (
          <Link key={n.href} href={n.href} onClick={onNavigate} className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "text-cream" : "text-cream/60 hover:text-cream"}`}>
            {active && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-white/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <n.icon size={18} className="relative" />
            <span className="relative">{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function AdminShell({ user, children }: { user: { name: string; role: Role }; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign(new URL("/login", window.location.origin));
  };
  const side = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-espresso px-4 py-6 text-cream">
      <div className="mb-8 flex items-center justify-between px-2">
        <Logo className="text-cream" />
        {onNavigate && (
          <button onClick={onNavigate} className="grid h-9 w-9 place-items-center rounded-full border border-white/20" aria-label="Tutup">
            <X size={16} />
          </button>
        )}
      </div>
      <Nav role={user.role} onNavigate={onNavigate} />
      <div className="mt-auto space-y-3">
        <Link href="/" target="_blank" className="label flex items-center gap-2 px-3 text-cream/50 hover:text-cream">
          <ExternalLink size={12} /> Lihat menu pelanggan
        </Link>
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-caramel font-bold text-espresso">{user.name.charAt(0)}</div>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-semibold">{user.name}</div>
            <div className="label text-cream/50">{ROLE_LABEL[user.role]}</div>
          </div>
          <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" aria-label="Keluar" title="Keluar">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-dvh bg-cream">
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">{side()}</aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-espresso/40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 w-72 lg:hidden" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 300, damping: 32 }}>
              {side(() => setOpen(false))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="min-w-0 flex-1">
        <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-cream/85 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Menu">
            <Menu size={18} />
          </button>
          <Logo />
          <span className="w-10" />
        </div>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
