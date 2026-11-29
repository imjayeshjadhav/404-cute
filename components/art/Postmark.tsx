/** A circular rubber postmark with wavy cancellation lines. Decorative. */
export function Postmark({
  top = "UNDERBURROW",
  bottom = "DEAD LETTERS",
  middle,
  colour = "#2f4d8f",
  className,
  waves = true,
}: {
  top?: string;
  bottom?: string;
  middle: string;
  colour?: string;
  className?: string;
  waves?: boolean;
}) {
  const id = `pm${Array.from(top + middle + bottom).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36)}`;
  return (
    <svg viewBox="0 0 260 120" className={className} aria-hidden="true" focusable="false">
      <g fill="none" stroke={colour} strokeWidth="3" opacity="0.88" strokeLinecap="round">
        <circle cx="60" cy="60" r="50" />
        <circle cx="60" cy="60" r="36" strokeWidth="2" />
        {waves &&
          [30, 46, 62, 78, 94].map((y) => (
            <path key={y} d={`M118 ${y} q 14 -9 28 0 t 28 0 t 28 0 t 28 0 t 28 0`} />
          ))}
      </g>
      <defs>
        <path id={`top-${id}`} d="M 17 60 A 43 43 0 0 1 103 60" />
        <path id={`bot-${id}`} d="M 15 62 A 45 45 0 0 0 105 62" />
      </defs>
      <g fill={colour} fontFamily="var(--font-body)" fontWeight="700" opacity="0.9">
        <text fontSize="10.5" letterSpacing="1.6">
          <textPath href={`#top-${id}`} startOffset="50%" textAnchor="middle">
            {top}
          </textPath>
        </text>
        <text fontSize="10" letterSpacing="1.6">
          <textPath href={`#bot-${id}`} startOffset="50%" textAnchor="middle" dominantBaseline="hanging">
            {bottom}
          </textPath>
        </text>
        <text x="60" y="64" textAnchor="middle" fontSize="11.5" letterSpacing="0.5">
          {middle}
        </text>
      </g>
    </svg>
  );
}

/** A hand-drawn pencil loop, drawn on with stroke-dash animation. */
export function PencilCircle({ className, animate = true }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 200 90" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <path
        pathLength={1}
        className={animate ? "pencil-draw" : undefined}
        d="M24 52 C 18 22, 92 8, 150 14 C 196 19, 198 62, 150 76 C 100 90, 22 84, 12 56 C 6 36, 60 18, 112 16"
        fill="none"
        stroke="#3c3633"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
}

/** Pencilled wavy underline. */
export function PencilUnderline({ className, colour = "#c21e46" }: { className?: string; colour?: string }) {
  return (
    <svg viewBox="0 0 300 16" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <path
        pathLength={1}
        className="pencil-draw"
        style={{ animationDelay: "700ms" }}
        d="M4 10 C 50 2, 90 15, 140 8 S 240 4, 296 9"
        fill="none"
        stroke={colour}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
