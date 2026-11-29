import type { ReactNode } from "react";
import { SECTION_BY_ID, type SectionId } from "@/lib/sections";
import { specForSection } from "@/lib/street/house";
import { SpecHouse } from "@/components/street/HouseSvg";
import { PencilUnderline } from "@/components/art/Postmark";

/**
 * The top of every inner page. Each page is a house on the gali, so its own
 * house, drawn exactly as the 404 page draws it, stands beside the heading.
 * The heading and first paragraph come from lib/sections.ts, the same words
 * the gali quotes when someone knocks on this door.
 */
export function PageHead({ id, kicker, children }: { id: SectionId; kicker: string; children?: ReactNode }) {
  const s = SECTION_BY_ID[id];
  return (
    <header className="flex flex-col-reverse items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="anim-rise font-hand text-2xl text-ink">{kicker}</p>
        <h1 className="anim-rise delay-1 mt-2 text-5xl text-soil-deep sm:text-6xl">{s.heading}</h1>
        <PencilUnderline className="mt-3 h-3 w-44 sm:w-64" />
        <p className="anim-rise delay-2 mt-5 text-lg leading-relaxed">{s.intro}</p>
        {children}
      </div>
      <div className="anim-drop w-28 shrink-0 [--settle:2deg] sm:w-36" aria-hidden="true">
        <SpecHouse spec={specForSection(id)} />
      </div>
    </header>
  );
}
