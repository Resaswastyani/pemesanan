"use client";
import { motion } from "motion/react";

function Shape({ type, color }: { type: string; color: string }) {
  switch (type) {
    case "beans":
      return (
        <svg viewBox="0 0 40 52" className="h-full w-full drop-shadow-md">
          <ellipse cx="20" cy="26" rx="17" ry="23" fill="#4A2A18" />
          <ellipse cx="15" cy="18" rx="6" ry="9" fill="#7A4A2C" opacity=".6" />
          <path d="M20 4 C 12 18, 28 32, 20 48" stroke="#2A160C" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "ice":
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full">
          <rect x="3" y="3" width="34" height="34" rx="8" fill="#fff" fillOpacity=".45" stroke="#fff" strokeWidth="1.5" />
          <path d="M9 10 L22 9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "leaf":
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow">
          <path d="M6 34 C 6 14, 20 4, 36 4 C 36 22, 24 34, 6 34 Z" fill={color} />
          <path d="M8 32 L30 10" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" />
        </svg>
      );
    case "berry":
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow">
          {[[14, 14], [24, 13], [19, 22], [11, 24], [27, 24], [19, 31]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6.5" fill={color} />
          ))}
          <circle cx="15" cy="12" r="2" fill="#fff" opacity=".6" />
        </svg>
      );
    case "cocoa":
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow">
          <rect x="6" y="6" width="28" height="28" rx="4" fill="#4A2616" transform="rotate(12 20 20)" />
          <path d="M12 14 h16 M12 20 h16 M12 26 h16" stroke="#6E3D24" strokeWidth="1.5" transform="rotate(12 20 20)" />
        </svg>
      );
    case "crumbs":
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow">
          <path d="M8 18 L20 6 L34 14 L30 32 L12 34 Z" fill={color} />
          <circle cx="18" cy="18" r="2" fill="#fff" opacity=".35" />
        </svg>
      );
    case "steam":
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full">
          <circle cx="20" cy="20" r="14" fill="#fff" opacity=".35" />
        </svg>
      );
    default: // drops
      return (
        <svg viewBox="0 0 40 50" className="h-full w-full drop-shadow">
          <path d="M20 4 C 30 18, 34 26, 34 32 A 14 14 0 0 1 6 32 C 6 26, 10 18, 20 4 Z" fill={color} />
          <ellipse cx="15" cy="30" rx="3" ry="5" fill="#fff" opacity=".45" />
        </svg>
      );
  }
}

const SPOTS = [
  { x: -36, y: -30, s: 46, r: -20 },
  { x: 34, y: -36, s: 34, r: 30 },
  { x: -42, y: 6, s: 30, r: 60 },
  { x: 40, y: 2, s: 52, r: -40 },
  { x: -28, y: 30, s: 26, r: 10 },
  { x: 30, y: 28, s: 36, r: 80 },
  { x: -14, y: -44, s: 22, r: 15 },
  { x: 16, y: 42, s: 28, r: -60 },
  { x: 46, y: -14, s: 20, r: 0 },
  { x: -48, y: -12, s: 24, r: 45 },
];

export default function Particles({ type, color, burstKey }: { type: string; color: string; burstKey: string | number }) {
  return (
    <div className="pointer-events-none absolute inset-0" key={burstKey}>
      {SPOTS.map((p, i) => (
        <motion.div
          key={i}
          className="absolute left-1/2 top-[45%]"
          style={{ width: `clamp(14px, ${p.s / 12}vw, ${p.s}px)`, height: `clamp(14px, ${p.s / 12}vw, ${p.s}px)` }}
          initial={{ x: "-50%", y: "-50%", left: "50%", top: "45%", scale: 0, rotate: 0, opacity: 0 }}
          animate={{ left: `${50 + p.x}%`, top: `${45 + p.y}%`, scale: 1, rotate: p.r, opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.35 + i * 0.03, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="bob h-full w-full" style={{ animationDelay: `${i * -0.7}s`, animationDuration: `${4 + (i % 4)}s` }}>
            <Shape type={type} color={color} />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
