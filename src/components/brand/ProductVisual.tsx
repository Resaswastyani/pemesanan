import { useId } from "react";
import Cup from "./Cup";
import type { Product } from "@/lib/types";

/** Piring keramik bermerek untuk foto makanan. */
export function Plate({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <div className={`relative aspect-square ${className}`}>
      <div className="absolute inset-[4%] translate-y-[6%] rounded-full bg-black/30 blur-2xl" />
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: "radial-gradient(circle at 35% 30%, #ffffff 0%, #f6f1ea 45%, #e4dbcf 75%, #cfc4b6 100%)",
          boxShadow: "inset 0 -10px 24px rgba(0,0,0,.12), inset 0 8px 18px rgba(255,255,255,.9)",
        }}
      />
      <div className="absolute inset-[9%] rounded-full" style={{ boxShadow: "inset 0 6px 16px rgba(0,0,0,.16), 0 1px 0 rgba(255,255,255,.9)" }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="absolute inset-[13%] h-[74%] w-[74%] rounded-full object-cover"
        style={{ boxShadow: "inset 0 0 30px rgba(0,0,0,.25)" }}
        loading="lazy"
      />
      <div className="pointer-events-none absolute inset-[13%] rounded-full" style={{ boxShadow: "inset 0 0 28px rgba(0,0,0,.28)" }} />
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute inset-0 h-full w-full">
        <path id={`${id}-r`} d="M100 100 m -89 0 a 89 89 0 1 1 178 0 a 89 89 0 1 1 -178 0" fill="none" />
        <text fontFamily="var(--font-mono)" fontSize="6.4" letterSpacing="2.4" fill="#a8998a" fontWeight="700">
          <textPath href={`#${id}-r`} startOffset="3%">
            AZYCOFFEE · KITCHEN · EST 2026 · AZYCOFFEE · KITCHEN · EST 2026 ·
          </textPath>
        </text>
      </svg>
    </div>
  );
}

/** Foto minuman asli (PNG/WebP transparan) yang berdiri di atas lantai, dengan bayangan lembut. */
export function DrinkPhoto({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute bottom-[0.5%] left-1/2 h-[4%] w-[64%] -translate-x-1/2 rounded-[50%] bg-black/30 blur-md" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full select-none object-contain object-bottom"
        style={{ filter: "drop-shadow(0 14px 18px rgba(0,0,0,.16))" }}
      />
    </div>
  );
}

export default function ProductVisual({ product, className = "" }: { product: Pick<Product, "kind" | "image_url" | "name" | "visual" | "theme">; className?: string }) {
  if (product.kind === "drink" && product.image_url) return <DrinkPhoto src={product.image_url} alt={product.name} className={className} />;
  if (product.kind === "food" || (product.image_url && !product.visual?.cup)) {
    return product.image_url ? (
      <Plate src={product.image_url} alt={product.name} className={className} />
    ) : (
      <div className={`aspect-square rounded-full bg-black/5 ${className}`} />
    );
  }
  return <Cup visual={product.visual} accent={product.theme?.accent} className={className} />;
}
