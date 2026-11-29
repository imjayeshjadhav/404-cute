import type { Animal } from "@/lib/data/staff";
import { Guide } from "./Guide";

/**
 * The four staff of Chhota Dak Ghar. Jayesh the mole is in Guide.tsx; the
 * others are here, in the same pencil-and-ink style. `asleep` closes their
 * eyes (the rota uses it for anyone who is off shift). Decorative unless a
 * `title` is given.
 */
interface Props {
  animal: Animal;
  asleep?: boolean;
  className?: string;
  title?: string;
}

const eyes = (asleep: boolean, lx: number, rx: number, y: number, r = 3.6) =>
  asleep ? (
    <g fill="none" stroke="#1f1510" strokeWidth="3" strokeLinecap="round">
      <path d={`M${lx - 6} ${y} Q${lx} ${y + 6} ${lx + 6} ${y}`} />
      <path d={`M${rx - 6} ${y} Q${rx} ${y + 6} ${rx + 6} ${y}`} />
    </g>
  ) : (
    <g fill="#1f1510">
      <circle cx={lx} cy={y} r={r} />
      <circle cx={rx} cy={y} r={r} />
    </g>
  );

const zzz = (x: number, y: number) => (
  <g fill="#2f4d8f" fontFamily="var(--font-hand)" fontSize="26">
    <text x={x} y={y}>z</text>
    <text x={x + 14} y={y - 16} fontSize="20">z</text>
    <text x={x + 26} y={y - 30} fontSize="15">z</text>
  </g>
);

function Hedgehog({ asleep }: { asleep: boolean }) {
  const spikes = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * (1.05 + (i / 16) * 0.9);
    const x1 = 110 + Math.cos(a) * 62;
    const y1 = 138 + Math.sin(a) * 58;
    const x2 = 110 + Math.cos(a) * 88;
    const y2 = 138 + Math.sin(a) * 84;
    const mx = 110 + Math.cos(a + 0.09) * 70;
    const my = 138 + Math.sin(a + 0.09) * 66;
    return <path key={i} d={`M${x1} ${y1} L${x2} ${y2} L${mx} ${my} Z`} fill="#5a3e2e" stroke="#592a35" strokeWidth="1.5" strokeLinejoin="round" />;
  });
  return (
    <>
      <ellipse cx="110" cy="206" rx="70" ry="9" fill="#592a35" opacity="0.18" />
      {spikes}
      <ellipse cx="110" cy="146" rx="66" ry="58" fill="#77533f" />
      <ellipse cx="110" cy="160" rx="46" ry="40" fill="#f4d9b8" />
      <path d="M72 140 Q110 100 148 140 Q130 128 110 128 Q90 128 72 140Z" fill="#f4d9b8" />
      <ellipse cx="110" cy="152" rx="9" ry="7" fill="#592a35" />
      <ellipse cx="76" cy="160" rx="10" ry="6" fill="#f7a1b5" opacity="0.6" />
      <ellipse cx="144" cy="160" rx="10" ry="6" fill="#f7a1b5" opacity="0.6" />
      {eyes(asleep, 92, 128, 138)}
      <path d="M100 166 Q110 174 120 166" fill="none" stroke="#592a35" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="68" cy="116" r="9" fill="#f4d9b8" stroke="#592a35" strokeWidth="2" />
      <circle cx="152" cy="116" r="9" fill="#f4d9b8" stroke="#592a35" strokeWidth="2" />
      <g stroke="#b9776a" strokeWidth="2">
        <ellipse cx="74" cy="188" rx="16" ry="11" fill="#f4b6a6" />
        <ellipse cx="146" cy="188" rx="16" ry="11" fill="#f4b6a6" />
      </g>
      <path d="M96 104 Q110 92 124 104" fill="none" stroke="#c21e46" strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

function Shrew({ asleep }: { asleep: boolean }) {
  return (
    <>
      <ellipse cx="110" cy="206" rx="64" ry="9" fill="#592a35" opacity="0.18" />
      <path d="M52 168 Q40 120 78 92 Q110 74 142 92 Q180 120 168 168 Q110 206 52 168Z" fill="#8a7a72" stroke="#592a35" strokeWidth="2.5" />
      <path d="M92 120 L110 178 L128 120 Q110 100 92 120Z" fill="#e8d9cc" />
      <path d="M96 128 L110 188 L124 128Z" fill="#fbe7a1" opacity="0" />
      <path d="M104 132 L110 160 L116 132Z" fill="#8a7a72" stroke="#592a35" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="110" cy="163" r="5" fill="#592a35" />
      <ellipse cx="74" cy="102" rx="14" ry="18" fill="#8a7a72" stroke="#592a35" strokeWidth="2.5" transform="rotate(-18 74 102)" />
      <ellipse cx="146" cy="102" rx="14" ry="18" fill="#8a7a72" stroke="#592a35" strokeWidth="2.5" transform="rotate(18 146 102)" />
      <ellipse cx="74" cy="104" rx="7" ry="10" fill="#f7a1b5" transform="rotate(-18 74 104)" />
      <ellipse cx="146" cy="104" rx="7" ry="10" fill="#f7a1b5" transform="rotate(18 146 104)" />
      {eyes(asleep, 92, 128, 128, 3)}
      <g stroke="#592a35" strokeWidth="1.6" strokeLinecap="round">
        <path d="M100 160 L70 154 M100 164 L68 168 M120 160 L150 154 M120 164 L152 168" />
      </g>
      <g stroke="#b9776a" strokeWidth="2">
        <ellipse cx="72" cy="186" rx="15" ry="10" fill="#f4b6a6" />
        <ellipse cx="148" cy="186" rx="15" ry="10" fill="#f4b6a6" />
      </g>
      <g transform="rotate(-20 158 70)">
        <rect x="153" y="38" width="9" height="42" rx="2" fill="#f2d26a" stroke="#592a35" strokeWidth="2" />
        <path d="M153 80 L157.5 90 L162 80Z" fill="#fbe7a1" stroke="#592a35" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
    </>
  );
}

function Toad({ asleep }: { asleep: boolean }) {
  return (
    <>
      <ellipse cx="110" cy="206" rx="78" ry="9" fill="#592a35" opacity="0.18" />
      <ellipse cx="110" cy="146" rx="78" ry="56" fill="#6b8e4e" stroke="#2f4a2a" strokeWidth="2.5" />
      <ellipse cx="110" cy="164" rx="52" ry="34" fill="#d8dca4" />
      <circle cx="74" cy="92" r="22" fill="#6b8e4e" stroke="#2f4a2a" strokeWidth="2.5" />
      <circle cx="146" cy="92" r="22" fill="#6b8e4e" stroke="#2f4a2a" strokeWidth="2.5" />
      {asleep ? (
        <g fill="none" stroke="#1f1510" strokeWidth="3" strokeLinecap="round">
          <path d="M62 94 Q74 104 86 94" />
          <path d="M134 94 Q146 104 158 94" />
        </g>
      ) : (
        <>
          <circle cx="74" cy="92" r="13" fill="#fff1cb" stroke="#1f1510" strokeWidth="2" />
          <circle cx="146" cy="92" r="13" fill="#fff1cb" stroke="#1f1510" strokeWidth="2" />
          <ellipse cx="74" cy="92" rx="3" ry="9" fill="#1f1510" />
          <ellipse cx="146" cy="92" rx="3" ry="9" fill="#1f1510" />
        </>
      )}
      <path d="M62 140 Q110 168 158 140" fill="none" stroke="#2f4a2a" strokeWidth="3.5" strokeLinecap="round" />
      <g fill="#4f6e38">
        <circle cx="62" cy="130" r="3.5" />
        <circle cx="78" cy="118" r="2.8" />
        <circle cx="146" cy="120" r="3.2" />
        <circle cx="160" cy="132" r="3.5" />
        <circle cx="100" cy="116" r="2.6" />
      </g>
      <circle cx="104" cy="126" r="2" fill="#2f4a2a" />
      <circle cx="116" cy="126" r="2" fill="#2f4a2a" />
      <ellipse cx="60" cy="150" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55" />
      <ellipse cx="160" cy="150" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55" />
      <g stroke="#2f4a2a" strokeWidth="2">
        <ellipse cx="62" cy="190" rx="22" ry="11" fill="#6b8e4e" />
        <ellipse cx="158" cy="190" rx="22" ry="11" fill="#6b8e4e" />
      </g>
      <path d="M96 76 Q110 66 124 76" fill="none" stroke="#c21e46" strokeWidth="4" strokeLinecap="round" />
      <circle cx="110" cy="76" r="2.6" fill="#c21e46" />
    </>
  );
}

export function Character({ animal, asleep = false, className, title }: Props) {
  if (animal === "mole") return <Guide mood={asleep ? "asleep" : "idle"} className={className} title={title} />;
  const labelled = Boolean(title);
  return (
    <svg
      viewBox="0 0 220 220"
      className={className}
      role={labelled ? "img" : undefined}
      aria-hidden={labelled ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {animal === "hedgehog" && <Hedgehog asleep={asleep} />}
      {animal === "shrew" && <Shrew asleep={asleep} />}
      {animal === "toad" && <Toad asleep={asleep} />}
      {asleep && zzz(160, 70)}
    </svg>
  );
}
