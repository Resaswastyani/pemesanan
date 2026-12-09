"use client";
import { motion } from "motion/react";

/** Gauge setengah lingkaran (kadar kafein 0-100). */
export default function Gauge({ value, color, label }: { value: number; color: string; label: string }) {
  const angle = -90 + (Math.max(0, Math.min(100, value)) / 100) * 180;
  const ticks = Array.from({ length: 21 });
  return (
    <div className="w-[150px] select-none">
      <svg viewBox="0 0 160 96" className="w-full overflow-visible">
        <path d="M14 84 A66 66 0 0 1 146 84" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="10" strokeLinecap="round" />
        <motion.path
          d="M14 84 A66 66 0 0 1 146 84"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0.02, value / 100) }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
        />
        {ticks.map((_, i) => {
          const a = Math.PI - (i / 20) * Math.PI;
          const r1 = i % 5 === 0 ? 50 : 54;
          return (
            <line
              key={i}
              x1={80 + Math.cos(a) * r1}
              y1={84 - Math.sin(a) * r1}
              x2={80 + Math.cos(a) * 58}
              y2={84 - Math.sin(a) * 58}
              stroke="currentColor"
              strokeOpacity={i % 5 === 0 ? 0.6 : 0.3}
              strokeWidth={i % 5 === 0 ? 1.6 : 1}
            />
          );
        })}
        <motion.g
          style={{ originX: "80px", originY: "84px" }}
          initial={{ rotate: -90 }}
          animate={{ rotate: angle }}
          transition={{ type: "spring", stiffness: 60, damping: 9, delay: 0.5 }}
        >
          <path d="M80 84 L77 84 L80 30 L83 84 Z" fill="currentColor" />
        </motion.g>
        <circle cx="80" cy="84" r="7" fill="currentColor" />
        <circle cx="80" cy="84" r="2.5" fill={color} />
      </svg>
      <div className="label -mt-1 flex justify-between opacity-60">
        <span>Low</span>
        <span>{label}</span>
        <span>Max</span>
      </div>
    </div>
  );
}
