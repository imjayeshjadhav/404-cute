import { createElement, useMemo } from "react";
import { ghostify, housePrims, lotPrims, VIEW_H, VIEW_W, type HouseSpec, type Prim } from "@/lib/street/house";
import type { PlanHouse } from "@/lib/street/plan";

/** SVG attribute names are kebab-case in the primitives; React wants camelCase. */
function reactProps(a: Prim["a"]) {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(a)) out[k === "class" ? "className" : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  return out;
}

export function PrimsGroup({ prims }: { prims: Prim[] }) {
  return (
    <>
      {prims.map((p, i) => createElement(p.t, { key: i, ...reactProps(p.a), ...(p.part ? { "data-part": p.part } : {}) }))}
    </>
  );
}

/**
 * The Old Greenhouse at No. 12, Chameli Gali: the story's last house. A glass
 * house lit from inside, tomatoes behind the panes, jasmine up the side, and a
 * real door (with a letterbox) so knocking and peeking work like any other house.
 */
function GreenhouseArt({ className = "" }: { className?: string }) {
  const INK = "#592a35";
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={`house-svg ${className}`} aria-hidden="true" focusable="false">
      <path d="M6 190h108" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      {/* the glass house, lit */}
      <path className="gh-glow" d="M16 190V104l44-40 44 40v86z" fill="#ffe28a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M16 104h88M16 132h88M16 160h88M38 84v106M82 84v106M60 64v40" stroke={INK} strokeWidth="1.4" opacity="0.55" />
      <path d="M24 98l10-9M88 122l8-7" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      {/* tomatoes behind the glass */}
      <g stroke="#256b3e" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M27 188v-30M93 188v-34" />
      </g>
      <g fill="#256b3e">
        <ellipse cx="23" cy="168" rx="5" ry="2.4" transform="rotate(-25 23 168)" />
        <ellipse cx="97" cy="164" rx="5" ry="2.4" transform="rotate(25 97 164)" />
      </g>
      <circle cx="30" cy="160" r="3.6" fill="#e8553d" stroke={INK} strokeWidth="1.2" />
      <circle cx="90" cy="156" r="3.6" fill="#e8553d" stroke={INK} strokeWidth="1.2" />
      {/* jasmine climbing the side: chameli */}
      <path d="M106 188c-6-14 6-22 0-36s5-20 0-34" fill="none" stroke="#256b3e" strokeWidth="1.8" />
      {[
        [106, 170],
        [103, 150],
        [107, 130],
        [104, 112],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cx="0" cy="-2.6" rx="1.4" ry="2.6" fill="#fffdf3" stroke={INK} strokeWidth="0.5" transform={`rotate(${d})`} />
          ))}
        </g>
      ))}
      {/* the door, with its letterbox */}
      <rect className="doorway" x="47" y="150" width="26" height="40" fill="#ffd36b" stroke={INK} strokeWidth="2" />
      <rect className="door-leaf" x="47" y="150" width="26" height="40" fill="#256b3e" stroke={INK} strokeWidth="2" />
      <rect className="letterbox" x="54" y="168" width="12" height="4" fill="#d9a441" stroke={INK} strokeWidth="1.2" />
      {/* house number */}
      <rect x="49" y="134" width="22" height="12" rx="2" fill="#fff1cb" stroke={INK} strokeWidth="1.4" />
      <text x="60" y="143" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={INK}>
        No. 12
      </text>
    </svg>
  );
}

/** The drawing of one house, vacant plot or ghost. Always decorative: the label and state are in text beside it. */
export function HouseArt({ house, className = "" }: { house: PlanHouse; className?: string }) {
  if (house.lot?.greenhouse) return <GreenhouseArt className={className} />;
  return <PlainHouseArt house={house} className={className} />;
}

function PlainHouseArt({ house, className = "" }: { house: PlanHouse; className?: string }) {
  const prims = useMemo(() => {
    if (house.type === "lot" && house.lot) {
      return lotPrims({ kind: house.lot.kind, letterDoor: house.lot.letterDoor, ghost: house.spec, ext: house.lot.ext });
    }
    const base = housePrims(house.spec);
    return house.type === "ghost" ? ghostify(base) : base;
  }, [house]);
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={`house-svg ${className}`} aria-hidden="true" focusable="false">
      <PrimsGroup prims={prims} />
    </svg>
  );
}

/** A plain house from a spec, for places that are not part of a plan (the town, the landing page). */
export function SpecHouse({ spec, ghost = false, className = "" }: { spec: HouseSpec; ghost?: boolean; className?: string }) {
  const prims = useMemo(() => (ghost ? ghostify(housePrims(spec)) : housePrims(spec)), [spec, ghost]);
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={`house-svg ${className}`} aria-hidden="true" focusable="false">
      <PrimsGroup prims={prims} />
    </svg>
  );
}
