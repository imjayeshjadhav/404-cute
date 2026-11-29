export type GuideMood = "idle" | "thinking" | "happy" | "worried" | "asleep";

const TENTACLES = Array.from({ length: 11 }, (_, i) => (i * 360) / 11);

/**
 * Jayesh, a star-nosed mole in an airmail cap. Reads addresses with the
 * nose, so the nose wiggles while thinking. Decorative by default: the
 * page always says in text what Jayesh is saying.
 */
export function Guide({
  mood = "idle",
  className,
  title,
}: {
  mood?: GuideMood;
  className?: string;
  title?: string;
}) {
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
      {/* ground shadow */}
      <ellipse cx="110" cy="206" rx="72" ry="9" fill="#3b271c" opacity="0.18" />

      {/* body */}
      <ellipse cx="110" cy="142" rx="72" ry="64" fill="#5a3e2e" />
      <ellipse cx="88" cy="112" rx="34" ry="22" fill="#6e4c39" opacity="0.8" />
      <ellipse cx="110" cy="170" rx="42" ry="30" fill="#77533f" />

      {/* pencil tucked behind the ear */}
      <g transform="rotate(32 168 78)">
        <rect x="163" y="44" width="10" height="46" rx="2" fill="#f2d26a" stroke="#3b271c" strokeWidth="2" />
        <rect x="163" y="44" width="10" height="8" rx="2" fill="#f7a1b5" stroke="#3b271c" strokeWidth="2" />
        <path d="M163 90 L168 102 L173 90 Z" fill="#fbe7a1" stroke="#3b271c" strokeWidth="2" strokeLinejoin="round" />
        <path d="M166.6 97 L168 102 L169.4 97 Z" fill="#3c3633" />
      </g>

      {/* airmail cap */}
      <path d="M58 98 Q62 50 110 46 Q158 50 162 98 Z" fill="#2f4d8f" stroke="#1f3463" strokeWidth="2.5" />
      <path d="M58 92 Q110 80 162 92 L162 103 Q110 91 58 103 Z" fill="#c21e46" />
      <path d="M112 100 Q152 98 178 112 Q146 118 112 108 Z" fill="#24406f" stroke="#1f3463" strokeWidth="2" />
      <g transform="translate(99 58)">
        <rect width="22" height="15" rx="2" fill="#fff6d6" stroke="#1f3463" strokeWidth="1.5" />
        <path d="M0.8 1 L11 8.5 L21.2 1" fill="none" stroke="#c21e46" strokeWidth="1.6" />
      </g>

      {/* cheeks */}
      <ellipse cx="72" cy="146" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55" />
      <ellipse cx="148" cy="146" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55" />

      {/* eyes */}
      {mood === "happy" || mood === "asleep" ? (
        <g fill="none" stroke="#1f1510" strokeWidth="3" strokeLinecap="round">
          <path d={mood === "asleep" ? "M81 120 Q88 128 95 120" : "M81 124 Q88 115 95 124"} />
          <path d={mood === "asleep" ? "M125 120 Q132 128 139 120" : "M125 124 Q132 115 139 124"} />
        </g>
      ) : (
        <g fill="#1f1510">
          <ellipse className="blink" cx="88" cy="122" rx="3.8" ry="4.2" />
          <ellipse className="blink" cx="132" cy="122" rx="3.8" ry="4.2" />
        </g>
      )}
      {mood === "worried" && (
        <g stroke="#3b271c" strokeWidth="3" strokeLinecap="round">
          <path d="M78 104 L96 110" />
          <path d="M142 104 L124 110" />
        </g>
      )}

      {/* round spectacles */}
      <g fill="rgb(255 246 214 / 0.22)" stroke="#3c3633" strokeWidth="3">
        <circle cx="88" cy="121" r="14" />
        <circle cx="132" cy="121" r="14" />
        <path d="M102 120 Q110 114 118 120" fill="none" />
      </g>

      {/* the star nose: eleven pink feelers */}
      <g className={mood === "thinking" ? "nose-wiggle" : undefined}>
        {TENTACLES.map((deg) => (
          <ellipse
            key={deg}
            cx="110"
            cy="137.5"
            rx="3.8"
            ry="8.5"
            transform={`rotate(${deg} 110 148)`}
            fill="#f7a1b5"
            stroke="#c21e46"
            strokeWidth="1.3"
          />
        ))}
        <circle cx="110" cy="148" r="6.5" fill="#f48ba4" stroke="#c21e46" strokeWidth="1.3" />
      </g>

      {/* mouth */}
      {mood === "worried" ? (
        <path d="M103 169 Q110 164 117 169" fill="none" stroke="#3b271c" strokeWidth="2.5" strokeLinecap="round" />
      ) : (
        <path d="M102 165 Q110 172 118 165" fill="none" stroke="#3b271c" strokeWidth="2.5" strokeLinecap="round" />
      )}

      {/* big digging paws */}
      <g stroke="#b9776a" strokeWidth="2">
        <ellipse cx="58" cy="176" rx="20" ry="14" fill="#f4b6a6" />
        <ellipse cx="162" cy="176" rx="20" ry="14" fill="#f4b6a6" />
      </g>
      <g stroke="#fff6d6" strokeWidth="3" strokeLinecap="round">
        <path d="M44 170 l-6 -4 M48 180 l-7 1 M52 187 l-5 5" />
        <path d="M176 170 l6 -4 M172 180 l7 1 M168 187 l5 5" />
      </g>
    </svg>
  );
}
