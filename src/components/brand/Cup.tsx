import { useId } from "react";
import type { Layer, Visual } from "@/lib/types";

/* ───────────────── util warna ───────────────── */
function hexToRgb(h: string) {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function luminance(h: string) {
  const [r, g, b] = hexToRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function shade(h: string, amt: number) {
  const [r, g, b] = hexToRgb(h).map((v) => Math.max(0, Math.min(255, Math.round(v + amt * 255))));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/* ───────────────── Logo yang tercetak di cup ───────────────── */
function CupLogo({ x, y, r, color, id }: { x: number; y: number; r: number; color: string; id: string }) {
  const ringR = r - 9;
  return (
    <g opacity={0.93}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={2.4} />
      <circle cx={x} cy={y} r={r - 18} fill="none" stroke={color} strokeWidth={1} opacity={0.7} />
      <path id={`${id}-ring`} d={`M ${x - ringR} ${y} a ${ringR} ${ringR} 0 1 1 ${ringR * 2} 0 a ${ringR} ${ringR} 0 1 1 ${-ringR * 2} 0`} fill="none" />
      <text fill={color} fontFamily="var(--font-mono)" fontSize={r * 0.19} letterSpacing={r * 0.06} fontWeight={700}>
        <textPath href={`#${id}-ring`} startOffset="0">
          AZYCOFFEE · SLOW COFFEE · EST 2026 ·
        </textPath>
      </text>
      <text
        x={x}
        y={y + r * 0.13}
        textAnchor="middle"
        fill={color}
        fontFamily="var(--font-serif)"
        fontStyle="italic"
        fontWeight={700}
        fontSize={r * 0.62}
      >
        azy
      </text>
      <path d={`M ${x - r * 0.2} ${y + r * 0.3} q ${r * 0.2} ${r * 0.12} ${r * 0.4} 0`} stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </g>
  );
}

/* ───────────────── ICED: gelas plastik bening ───────────────── */
function IcedCup({ layers, topping, accent, uid }: { layers: Layer[]; topping?: string; accent: string; uid: string }) {
  const TOP = 112;
  const BOT = 470;
  const H = BOT - TOP;
  const body = "M28 72 L66 458 Q67 470 80 470 L220 470 Q233 470 234 458 L272 72 Z";

  // gradient lapisan (atas → bawah) dengan transisi halus
  const stops: { o: number; c: string }[] = [];
  let acc = 0;
  const total = layers.reduce((s, l) => s + l.h, 0) || 1;
  layers.forEach((l, i) => {
    const start = acc / total;
    acc += l.h;
    const end = acc / total;
    const blend = 0.035;
    stops.push({ o: i === 0 ? 0 : Math.min(end, start + blend), c: l.c });
    stops.push({ o: i === layers.length - 1 ? 1 : Math.max(start, end - blend), c: l.c });
  });

  // warna logo: kontras dengan lapisan di posisi logo
  const logoY = 300;
  const frac = (logoY - TOP) / H;
  let a2 = 0;
  let under = layers[layers.length - 1]?.c ?? "#000000";
  for (const l of layers) {
    a2 += l.h / total;
    if (frac <= a2) {
      under = l.c;
      break;
    }
  }
  const logoColor = luminance(under) > 0.35 ? "#2B1A12" : "#FBF4EA";
  const topColor = layers[0]?.c ?? "#ffffff";

  const ice = [
    { x: 92, y: 128, w: 54, r: -14 },
    { x: 158, y: 120, w: 58, r: 10 },
    { x: 118, y: 178, w: 50, r: 24 },
    { x: 178, y: 186, w: 46, r: -20 },
    { x: 78, y: 214, w: 42, r: 8 },
  ];

  const drops = [
    [52, 160, 2.2], [60, 230, 1.6], [244, 140, 2], [236, 250, 1.4], [70, 360, 1.8], [228, 380, 2.2], [56, 300, 1.2], [242, 320, 1.5], [84, 420, 1.4], [214, 430, 1.6],
  ];

  return (
    <>
      <defs>
        <clipPath id={`${uid}-clip`}>
          <path d={body} />
        </clipPath>
        <linearGradient id={`${uid}-liq`} x1="0" y1={TOP} x2="0" y2={BOT} gradientUnits="userSpaceOnUse">
          {stops.map((s, i) => (
            <stop key={i} offset={s.o} stopColor={s.c} />
          ))}
        </linearGradient>
        <linearGradient id={`${uid}-vol`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="0.18" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.82" stopColor="#000" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={`${uid}-plastic`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.08" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.2" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.86" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.93" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`${uid}-air`} x1="0" y1="72" x2="0" y2={TOP} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.32" />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id={`${uid}-soft`}>
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>

      {/* bayangan */}
      <ellipse cx="150" cy="478" rx="96" ry="12" fill="#000" opacity="0.28" filter={`url(#${uid}-blur)`} />

      {/* sedotan bagian luar */}
      <g>
        <path d="M172 66 L204 -34 L220 -30 L188 70 Z" fill="#2B1A12" />
        <path d="M175 64 L206 -32 L210 -31 L179 66 Z" fill="#fff" opacity="0.22" />
      </g>

      <g clipPath={`url(#${uid}-clip)`}>
        {/* udara di atas cairan */}
        <rect x="0" y="60" width="300" height={TOP - 60} fill={`url(#${uid}-air)`} />
        {/* cairan */}
        <rect x="0" y={TOP} width="300" height={H + 10} fill={`url(#${uid}-liq)`} />
        {/* drizzle di dinding */}
        {topping === "drizzle" && (
          <g stroke={shade(accent, -0.05)} strokeWidth="5" fill="none" opacity="0.85" strokeLinecap="round">
            <path d="M62 120 q 10 40 -2 80 t 6 90 t -4 70" />
            <path d="M236 118 q -12 50 2 90 t -6 80" />
            <path d="M120 116 q 6 30 -4 54" opacity="0.6" />
          </g>
        )}
        {/* sedotan di dalam */}
        <path d="M168 60 L132 470 L148 470 L184 60 Z" fill="#2B1A12" opacity="0.55" />
        {/* es batu */}
        {ice.map((c, i) => (
          <g key={i} transform={`rotate(${c.r} ${c.x + c.w / 2} ${c.y + c.w / 2})`}>
            <rect x={c.x} y={c.y} width={c.w} height={c.w * 0.92} rx="10" fill="#fff" opacity="0.22" />
            <rect x={c.x} y={c.y} width={c.w} height={c.w * 0.92} rx="10" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
            <path d={`M${c.x + 8} ${c.y + 10} L${c.x + c.w * 0.55} ${c.y + 8}`} stroke="#fff" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ))}
        {/* permukaan cairan */}
        <ellipse cx="150" cy={TOP} rx="122" ry="9" fill={shade(topColor, 0.06)} />
        <ellipse cx="150" cy={TOP + 1} rx="122" ry="9" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" />
        {topping === "cocoa" &&
          Array.from({ length: 70 }).map((_, i) => (
            <circle key={i} cx={40 + ((i * 37) % 220)} cy={TOP - 6 + ((i * 13) % 26)} r={0.9 + (i % 3) * 0.6} fill="#4A2A18" opacity="0.75" />
          ))}
        {topping === "crumb" &&
          Array.from({ length: 22 }).map((_, i) => (
            <ellipse key={i} cx={50 + ((i * 47) % 200)} cy={TOP - 4 + ((i * 11) % 18)} rx={3 + (i % 3)} ry={2 + (i % 2)} fill={i % 2 ? "#B8834D" : "#8F5E35"} opacity="0.9" />
          ))}
        {/* volume silindris */}
        <rect x="0" y="60" width="300" height="420" fill={`url(#${uid}-vol)`} />
        {/* logo tercetak */}
        <CupLogo x={150} y={logoY} r={46} color={logoColor} id={uid} />
        {/* kilau plastik */}
        <rect x="0" y="60" width="300" height="420" fill={`url(#${uid}-plastic)`} />
        <path d="M46 96 L80 446" stroke="#fff" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" filter={`url(#${uid}-soft)`} />
        <path d="M60 96 L90 430" stroke="#fff" strokeOpacity="0.18" strokeWidth="3" strokeLinecap="round" />
        {/* embun */}
        {drops.map(([x, y, r], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={r} ry={r * 1.3} fill="#fff" opacity="0.4" />
            <circle cx={x - r * 0.3} cy={y - r * 0.4} r={r * 0.35} fill="#fff" opacity="0.9" />
          </g>
        ))}
      </g>

      {/* outline gelas */}
      <path d={body} fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" />
      <path d={body} fill="none" stroke="#000" strokeOpacity="0.08" strokeWidth="1" />
      {/* tutup flat lid */}
      <ellipse cx="150" cy="72" rx="124" ry="11" fill="#fff" fillOpacity="0.22" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" />
      <path d="M30 70 Q150 44 270 70" fill="#fff" fillOpacity="0.18" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.5" />
      <ellipse cx="150" cy="66" rx="70" ry="5" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" />
    </>
  );
}

/* ───────────────── HOT: paper cup + sleeve ───────────────── */
function HotCup({ body = "#F5EEE4", sleeve = "#B98A5E", uid }: { body?: string; sleeve?: string; uid: string }) {
  const path = "M52 110 L80 458 Q82 470 94 470 L206 470 Q218 470 220 458 L248 110 Z";
  const dark = luminance(body) < 0.2;
  const lid = dark ? "#F1E6D6" : "#2B1A12";
  const sleeveLogo = luminance(sleeve) > 0.35 ? "#2B1A12" : "#FBF4EA";
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-paper`} x1="0" x2="1">
          <stop offset="0" stopColor={shade(body, -0.16)} />
          <stop offset="0.25" stopColor={shade(body, 0.02)} />
          <stop offset="0.45" stopColor={shade(body, 0.06)} />
          <stop offset="0.8" stopColor={shade(body, -0.06)} />
          <stop offset="1" stopColor={shade(body, -0.2)} />
        </linearGradient>
        <linearGradient id={`${uid}-sleeve`} x1="0" x2="1">
          <stop offset="0" stopColor={shade(sleeve, -0.14)} />
          <stop offset="0.35" stopColor={shade(sleeve, 0.05)} />
          <stop offset="0.75" stopColor={shade(sleeve, -0.03)} />
          <stop offset="1" stopColor={shade(sleeve, -0.18)} />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="0" x2="1">
          <stop offset="0" stopColor={shade(lid, dark ? -0.12 : 0.02)} />
          <stop offset="0.4" stopColor={shade(lid, dark ? 0.04 : 0.12)} />
          <stop offset="1" stopColor={shade(lid, dark ? -0.16 : -0.02)} />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id={`${uid}-steam`}>
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <ellipse cx="150" cy="478" rx="88" ry="11" fill="#000" opacity="0.28" filter={`url(#${uid}-blur)`} />

      {/* uap */}
      <g filter={`url(#${uid}-steam)`} stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round">
        <path className="steam" style={{ animationDelay: "0s" }} d="M120 40 q -14 -20 0 -40 t 0 -40" />
        <path className="steam" style={{ animationDelay: "1.1s" }} d="M152 34 q 14 -20 0 -40 t 0 -40" />
        <path className="steam" style={{ animationDelay: "2.1s" }} d="M184 40 q -12 -20 0 -40 t 0 -40" />
      </g>

      <path d={path} fill={`url(#${uid}-paper)`} />
      {/* lipatan bawah */}
      <path d="M79 450 L221 450 L220 458 Q218 470 206 470 L94 470 Q82 470 80 458 Z" fill="#000" opacity="0.08" />

      {/* sleeve */}
      <path d="M59 200 L241 200 L231 344 L69 344 Z" fill={`url(#${uid}-sleeve)`} />
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={i} x1={62 + i * 10} y1="204" x2={70 + i * 9} y2="340" stroke="#000" strokeOpacity="0.05" strokeWidth="1" />
      ))}
      <path d="M59 200 L241 200" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
      <path d="M69 344 L231 344" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
      <CupLogo x={150} y={272} r={48} color={sleeveLogo} id={uid} />

      {/* kilau kertas */}
      <path d="M78 120 L100 446" stroke="#fff" strokeOpacity="0.35" strokeWidth="10" strokeLinecap="round" filter={`url(#${uid}-steam)`} />

      {/* tutup */}
      <path d="M44 96 Q44 90 52 90 L248 90 Q256 90 256 96 L256 108 Q256 114 248 114 L52 114 Q44 114 44 108 Z" fill={`url(#${uid}-lid)`} />
      <path d="M64 90 Q68 68 92 64 L208 64 Q232 68 236 90 Z" fill={`url(#${uid}-lid)`} />
      <path d="M92 64 L208 64" stroke="#fff" strokeOpacity="0.2" strokeWidth="2" />
      <ellipse cx="188" cy="74" rx="14" ry="4" fill="#000" opacity="0.45" />
      <path d="M48 102 L252 102" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
    </>
  );
}

export default function Cup({ visual, accent = "#B5713E", className }: { visual: Visual; accent?: string; className?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 -40 300 540" className={className} aria-hidden>
      {visual.cup === "hot" ? (
        <HotCup body={visual.body} sleeve={visual.sleeve} uid={uid} />
      ) : (
        <IcedCup layers={visual.layers?.length ? visual.layers : [{ c: "#8C5A3A", h: 1 }]} topping={visual.topping} accent={accent} uid={uid} />
      )}
    </svg>
  );
}
