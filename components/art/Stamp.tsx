import type { CSSProperties, ReactNode } from "react";

export type StampMotif = "envelope" | "lamp" | "mole" | "key" | "seed" | "acorn" | "door";

function Motif({ motif }: { motif: StampMotif }) {
  const ink = "#fff6d6";
  switch (motif) {
    case "envelope":
      return (
        <g fill="none" stroke={ink} strokeWidth="4" strokeLinejoin="round">
          <rect x="22" y="38" width="56" height="38" rx="3" />
          <path d="M22 40 L50 60 L78 40" />
          <path d="M22 76 L42 56 M78 76 L58 56" opacity="0.6" />
        </g>
      );
    case "lamp":
      return (
        <g fill="none" stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M50 18 V32" />
          <path d="M34 50 Q50 26 66 50 Z" fill={ink} fillOpacity="0.25" />
          <circle cx="50" cy="56" r="7" fill={ink} />
          <path d="M30 70 L22 78 M70 70 L78 78 M50 72 V84" opacity="0.7" />
        </g>
      );
    case "mole":
      return (
        <g>
          <ellipse cx="50" cy="62" rx="28" ry="24" fill={ink} fillOpacity="0.25" stroke={ink} strokeWidth="4" />
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} cx="50" cy="56" rx="2.4" ry="5" transform={`rotate(${i * 40} 50 62)`} fill={ink} />
          ))}
          <circle cx="40" cy="52" r="2.5" fill={ink} />
          <circle cx="60" cy="52" r="2.5" fill={ink} />
        </g>
      );
    case "key":
      return (
        <g fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
          <circle cx="36" cy="50" r="12" />
          <path d="M48 50 H80 M70 50 V60 M78 50 V58" />
        </g>
      );
    case "seed":
      return (
        <g fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 82 V44" />
          <path d="M50 56 Q32 52 30 34 Q46 36 50 52" fill={ink} fillOpacity="0.3" />
          <path d="M50 48 Q66 44 70 26 Q54 28 50 44" fill={ink} fillOpacity="0.3" />
          <path d="M36 82 H64" />
        </g>
      );
    case "acorn":
      return (
        <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
          <path d="M32 46 Q50 30 68 46 Z" fill={ink} fillOpacity="0.4" />
          <path d="M36 46 Q36 76 50 82 Q64 76 64 46 Z" fill="none" />
          <path d="M50 30 V22" strokeLinecap="round" />
        </g>
      );
    case "door":
      return (
        <g fill="none" stroke={ink} strokeWidth="4">
          <path d="M30 84 V44 Q50 18 70 44 V84 Z" fill={ink} fillOpacity="0.2" />
          <circle cx="60" cy="62" r="3" fill={ink} />
        </g>
      );
  }
}

/**
 * A scalloped postage stamp. The perforations come from the .stamp
 * radial-gradient tile in globals.css. Decorative unless `label` is set.
 */
export function Stamp({
  colour = "#c21e46",
  motif = "envelope",
  value = "404",
  width = 96,
  tilt = 0,
  label,
  className = "",
  style,
  children,
  paper,
}: {
  colour?: string;
  motif?: StampMotif;
  value?: string;
  width?: number;
  tilt?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  paper?: string;
}) {
  const r = Math.max(3, Math.round(width / 20));
  return (
    <span
      className={`stamp-shadow ${className}`}
      style={{ ["--tilt" as string]: `${tilt}deg`, transform: `rotate(${tilt}deg)`, ...style }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
     <span className="stamp" style={{ ["--r" as string]: `${r}px`, ["--paper" as string]: paper }}>
      <span className="stamp-face block" style={{ width, background: colour }}>
        <svg viewBox="0 0 100 120" className="block h-auto w-full" aria-hidden="true" focusable="false">
          <rect x="6" y="6" width="88" height="108" rx="3" fill="none" stroke="#fff6d6" strokeOpacity="0.45" strokeWidth="1.5" />
          <Motif motif={motif} />
          <text x="88" y="108" textAnchor="end" fontFamily="var(--font-display)" fontSize="20" fill="#fff6d6">
            {value}
          </text>
          <text x="50" y="19" textAnchor="middle" fontFamily="var(--font-body)" fontWeight="700" fontSize="8" letterSpacing="0.6" fill="#fff6d6" opacity="0.9">
            Underburrow
          </text>
        </svg>
        {children}
      </span>
     </span>
    </span>
  );
}
