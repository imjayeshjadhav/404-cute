"use client";

import Link from "next/link";
import { DEMO_LOST_PATH } from "@/lib/sections";
import { hasStarted, isDone, progress } from "@/lib/journey-model";
import { completeTask } from "@/lib/journey";
import { useStory, useVisits } from "@/lib/hooks";
import { MISSION, REPLY_LETTER, missionStatus, nextAction } from "@/lib/story";
import { Says } from "./Says";

const LOST_AGAIN = ["/old-greenhouse/potting-shed", "/letters/to-the-banyan-tree", "/blog/2019/monsoon-notes", "/shop/kites.php", "/register/page-7", "/chai/second-cup"];

/** A fresh broken address each time: a full page load, so it is a real 404 with a new gali. */
export function getLostAgain() {
  const pick = LOST_AGAIN[Math.floor(Math.random() * LOST_AGAIN.length)];
  // A full page load on purpose: the server answers with a real HTTP 404, as a judge's typed URL would.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`${pick}-${Math.random().toString(36).slice(2, 6)}`);
}

/** The envelope on the counter: pencilled address, crossed out, a wax seal. */
function Envelope({ delivered }: { delivered: boolean }) {
  return (
    <svg viewBox="0 0 240 170" className="w-full max-w-[17rem]" aria-hidden="true" focusable="false">
      <g transform="rotate(-4 120 85)">
        <rect x="10" y="20" width="220" height="136" rx="6" fill="#fff1cb" stroke="#592a35" strokeWidth="3" />
        <path d="M12 24 L120 98 L228 24" fill="none" stroke="#592a35" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="178" y="32" width="38" height="44" rx="2" fill="#f8c9ba" stroke="#592a35" strokeWidth="2" strokeDasharray="4 3" />
        <path d="M188 46h18M188 54h18M188 62h12" stroke="#592a35" strokeWidth="2" strokeLinecap="round" />
        <text x="30" y="120" fontFamily="var(--font-hand)" fontSize="17" fill="#3c3633">
          To: The Old Greenhouse
        </text>
        <path d="M28 114 Q110 106 196 116" fill="none" stroke="#c21e46" strokeWidth="2.5" strokeLinecap="round" />
        <text x="96" y="146" fontFamily="var(--font-hand)" fontSize="18" fill="#c21e46" transform="rotate(-6 120 140)">
          {delivered ? "Delivered!" : "Moved. Where?"}
        </text>
        <circle cx="120" cy="98" r="14" fill="#b87579" stroke="#592a35" strokeWidth="2" />
        <path d="M113 98l5 5 9-10" fill="none" stroke="#fff1cb" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/**
 * The home page's prologue: tonight's undeliverable letter, the mission, and
 * a clear way to start, continue, or finish. Everything works without it:
 * it only points at real pages.
 */
export function Prologue() {
  const j = useStory();
  const visits = useVisits();
  const started = hasStarted(j);
  const finished = isDone(j, "finished");
  const next = nextAction(j);
  const { done, total } = progress(j);

  return (
    <section id="prologue" tabIndex={-1} className="mx-auto mt-12 max-w-6xl px-4 sm:px-6" aria-labelledby="prologue-title" data-prologue>
      <div className="counter-frame">
        <div className="counter-card grid gap-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:items-center">
          <div className="justify-self-center">
            <Envelope delivered={finished} />
          </div>
          <div>
            <p className="font-hand text-xl text-ink">Tonight&rsquo;s letter</p>
            <h2 id="prologue-title" className="mt-1 text-3xl text-wine sm:text-4xl">
              {finished ? "The Old Greenhouse has its letter" : "A letter nobody can deliver"}
            </h2>

            {!started && (
              <>
                <Says who="jayesh" className="mt-4">
                  A letter for the Old Greenhouse keeps coming back. It moved, and nobody wrote down where. Will you help me find it?
                </Says>
                <p className="mt-4 max-w-xl">
                  <strong>Your mission:</strong> {MISSION} Four of us each know a piece of the way, and who&rsquo;s awake depends on the time where you are.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link prefetch={false} href={DEMO_LOST_PATH} className="btn btn-ink" onClick={() => completeTask("signed")} data-take-letter>
                    Take the letter down the gali
                  </Link>
                  <Link href="/staff" className="btn btn-paper">
                    Meet the staff first
                  </Link>
                </div>
              </>
            )}

            {started && !finished && (
              <>
                <Says who="jayesh" className="mt-4">
                  Welcome back. {missionStatus(j)}
                </Says>
                <p className="mt-3 text-pencil">
                  Route card: {done} of {total} stamps.
                </p>
                {next && (
                  <Link prefetch={false} href={next.href} className="btn btn-ink mt-4" data-continue>
                    Continue: {next.label}
                  </Link>
                )}
              </>
            )}

            {finished && (
              <>
                <Says who="jayesh" className="mt-4">
                  Thank you, helper. The greenhouse is green and happy in Ashwini&rsquo;s planter.
                </Says>
                {visits >= 3 && (
                  <div className="reply-letter mt-4" data-reply-letter>
                    <p className="font-hand text-lg text-ink">A letter came for you:</p>
                    <p className="font-hand text-xl">&ldquo;{REPLY_LETTER}&rdquo;</p>
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/credits" className="btn btn-ink">
                    Read your shift receipt
                  </Link>
                  <button type="button" className="btn btn-paper" onClick={getLostAgain}>
                    Get lost again
                  </button>
                </div>
              </>
            )}

            <p className="mt-6 max-w-2xl text-sm text-pencil">
              How it works: every address on this site that doesn&rsquo;t exist ends at Jayesh&rsquo;s dead letter desk, with a real HTTP 404. There your address
              becomes a gali: every real page is a house. Knock, peek through the letterboxes, and hand your letter to the house that takes it.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
