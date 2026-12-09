"use client";
import { useEffect } from "react";
import { Printer } from "lucide-react";

export default function PrintButton({ auto }: { auto?: boolean }) {
  useEffect(() => {
    if (auto) setTimeout(() => window.print(), 500);
  }, [auto]);
  return (
    <button onClick={() => window.print()} className="flex items-center gap-2 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream">
      <Printer size={14} /> Cetak struk
    </button>
  );
}
