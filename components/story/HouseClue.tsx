"use client";

import Link from "next/link";
import { CLUE_TEXT, isDone } from "@/lib/journey-model";
import { useStory } from "@/lib/hooks";
import { TOMATO_LABEL } from "@/lib/story";
import { Says } from "./Says";

/**
 * Chapter 3 at Seeds & Parcels: Ashwini's part of the address. The clue is
 * grown, not handed over: plant the tomato from the dead letter and read its
 * label once it sprouts (lib/data/parcels.ts, six seconds).
 */
export function HouseClue() {
  const j = useStory();
  const found = isDone(j, "house");
  if (j.quiet && !found) return null;
  return (
    <section aria-labelledby="house-clue-title" className="counter-frame" data-house-clue={found ? "found" : "open"}>
      <div className="counter-card">
        <p className="font-hand text-xl text-ink">The Old Greenhouse, line two: the house</p>
        <h2 id="house-clue-title" className="text-2xl text-wine sm:text-3xl">
          {found ? `The label says “${TOMATO_LABEL}”` : "A seed that came in a dead letter"}
        </h2>
        <Says who="ashwini" className="mt-3">
          {found
            ? "So it lives at number twelve. Veena has the last line, the PIN, at Postal Rates."
            : "The “Old greenhouse tomato” is the last packet on the shelf. Plant it, and when it sprouts its label says which house it grew up in."}
        </Says>
        {found && (
          <p className="mt-4">
            Your clue: <strong className="font-hand text-xl text-wine">{CLUE_TEXT.house}</strong>{" "}
            <Link href="/rates" className="link-pencil ml-2 font-bold">
              Go to Postal Rates
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
