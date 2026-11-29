"use client";

import Link from "next/link";
import { isDone } from "@/lib/journey-model";
import { completeTask } from "@/lib/journey";
import { useStory } from "@/lib/hooks";
import { specForAddress } from "@/lib/street/house";
import { SpecHouse } from "@/components/street/HouseSvg";
import { Says } from "./Says";

const GREENHOUSE = specForAddress("/the-old-greenhouse");

/**
 * Chapter 2, Tanuja's register: the Old Greenhouse is a faint pencil house at
 * the top of the register. Reading its entry gives the first clue (the lane).
 */
export function RegisterEntry() {
  const j = useStory();
  const read = isDone(j, "register");

  return (
    <section id="register" tabIndex={-1} aria-labelledby="register-title" className="counter-frame" data-register>
      <div className="counter-card grid gap-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">
        <div className="mx-auto w-32 opacity-80 sm:w-36">
          <SpecHouse spec={GREENHOUSE} ghost />
        </div>
        <div>
          <p className="font-hand text-xl text-ink">Register, page 404</p>
          <h2 id="register-title" className="text-2xl text-wine sm:text-3xl">
            The Old Greenhouse
          </h2>
          {read ? (
            <>
              <p className="register-entry mt-2" data-register-entry>
                Moved. New lane: <strong>Gali No. 404</strong>. House: ask Ashwini. <span className="text-pencil">(pencil, T.)</span>
              </p>
              <Says who="tanuja" className="mt-3">
                Same street! Clue one. Ashwini will know which house. Seeds &amp; Parcels, go!
              </Says>
              <Link href="/parcels" className="btn btn-paper btn-small mt-4">
                Go to Seeds &amp; Parcels
              </Link>
            </>
          ) : (
            <>
              <Says who="tanuja" className="mt-2">
                My register! Every address anyone ever lost, in pencil. The faint one is the Old Greenhouse.
              </Says>
              <button type="button" className="btn btn-ink mt-4" onClick={() => completeTask("register")} data-read-entry>
                Read the Old Greenhouse&rsquo;s entry
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
