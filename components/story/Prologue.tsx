"use client";

import Link from "next/link";
import { DEMO_LOST_PATH } from "@/lib/sections";
import { isDone } from "@/lib/journey-model";
import { useStory, useVisits } from "@/lib/hooks";
import { MISSION, REPLY_LETTER, missionStatus } from "@/lib/story";
import { Envelope } from "./Envelope";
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
function EnvelopeArt({ delivered }: { delivered: boolean }) {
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
 * The front counter's story card: the letter for the Old Greenhouse. Before
 * the gali it says what the mission is; after it, the envelope waits for the
 * new address; after the delivery, the counter says thank you.
 */
export function Prologue() {
  const j = useStory();
  const visits = useVisits();
  const started = isDone(j, "delivered");
  const finished = isDone(j, "finished");

  return (
    <section id="prologue" tabIndex={-1} className="mx-auto mt-12 max-w-6xl px-4 sm:px-6" aria-labelledby="prologue-title" data-prologue={finished ? "done" : started ? "envelope" : "start"}>
      <div className="counter-frame">
        <div className="counter-card grid gap-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:items-center">
          <div className="justify-self-center">
            <EnvelopeArt delivered={finished} />
          </div>
          <div>
            <p className="font-hand text-xl text-ink">Tonight&rsquo;s letter</p>
            <h2 id="prologue-title" className="mt-1 text-3xl text-wine sm:text-4xl">
              {finished ? "The Old Greenhouse has its letter" : started ? "Where did the Old Greenhouse go?" : "A letter nobody can deliver"}
            </h2>

            {!started && (
              <>
                <Says who="jayesh" className="mt-4">
                  This letter is for the Old Greenhouse, at its old address. Walk it down the gali and see who takes it.
                </Says>
                <p className="mt-4 max-w-xl">
                  <strong>Your mission:</strong> {MISSION} Who helps you depends on whose shift it is, by your own clock.
                </p>
                <Link prefetch={false} href={DEMO_LOST_PATH} className="btn btn-ink mt-5" data-take-letter>
                  Take the letter down the gali
                </Link>
              </>
            )}

            {started && !finished && (
              <>
                <Says who="jayesh" className="mt-4">
                  It moved, with no forwarding address. Tanuja, Ashwini and Veena each know one line of the new one. {missionStatus(j)}
                </Says>
                <div className="mt-5">
                  <Envelope journey={j} />
                </div>
              </>
            )}

            {finished && (
              <>
                <Says who="jayesh" className="mt-4">
                  Thank you, helper. The greenhouse is green and happy in Chameli Gali.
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
              How it works: every address on this site that doesn&rsquo;t exist ends at the dead letter desk, with a real HTTP 404. There your address becomes
              a gali: every real page is a house. Knock, peek through the letterboxes, and hand your letter to the house that takes it.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
