import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const serif = Fraunces({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"] });
const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: { default: "AzyCoffee · Slow coffee for fast days", template: "%s · AzyCoffee" },
  description: "Pesan kopi & makanan AzyCoffee langsung dari meja. Scan, pilih, bayar.",
};

export const viewport: Viewport = { themeColor: "#2B1A12", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${serif.variable} ${sans.variable} ${mono.variable} antialiased`}>
      <body className="min-h-dvh bg-cream text-espresso">{children}</body>
    </html>
  );
}
