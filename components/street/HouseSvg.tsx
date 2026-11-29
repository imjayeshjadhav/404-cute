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

/** The drawing of one house, vacant plot or ghost. Always decorative: the label and state are in text beside it. */
export function HouseArt({ house, className = "" }: { house: PlanHouse; className?: string }) {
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
