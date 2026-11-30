"use client";

import Link from "next/link";
import { DEMO_LOST_PATH } from "@/lib/sections";
import { formatPin } from "@/lib/sorter";
import type { StreetPlan } from "@/lib/street/plan";
import { useHour } from "@/lib/hooks";
import { NAME, REPLY_LETTER, finaleLines } from "@/lib/story";
import { StaffFace } from "./StaffFace";

/**
 * The finale picture: the Old Greenhouse, now a little glass house in
 * Chameli Gali, the tomato inside, the letter leaning on the glass, a
 * "delivered home" wax seal, and all four staff gathered round.
 * Decorative: every word of the scene is in the text beside it.
 */
function FinaleScene() {
  return (
    <div className="finale-scene" aria-hidden="true">
      <svg viewBox="0 0 260 210" className="w-full" focusable="false">
        <path d="M40 150h180l-14 52H54z" fill="#b8532e" stroke="#592a35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M34 140h192v14H34z" fill="#c9653c" stroke="#592a35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M70 172h120" stroke="#592a35" strokeWidth="2" strokeDasharray="5 6" opacity="0.5" />
        <path d="M78 140V82l52-34 52 34v58" fill="rgb(255 226 138 / 0.55)" stroke="#592a35" strokeWidth="3" strokeLinejoin="round" className="finale-glow" />
        <path d="M130 48v92M78 104h104M104 66v74M156 66v74" stroke="#592a35" strokeWidth="1.8" opacity="0.55" />
        <path d="M86 88l14-9" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        <path d="M130 140v-44" stroke="#256b3e" strokeWidth="4" strokeLinecap="round" />
        <g fill="#256b3e" stroke="#163f25" strokeWidth="1.5">
          <ellipse cx="118" cy="122" rx="11" ry="5" transform="rotate(-25 118 122)" />
          <ellipse cx="142" cy="116" rx="11" ry="5" transform="rotate(25 142 116)" />
          <ellipse cx="120" cy="102" rx="9" ry="4.5" transform="rotate(-30 120 102)" />
        </g>
        <circle cx="140" cy="100" r="8" fill="#e8553d" stroke="#592a35" strokeWidth="2" />
        <circle cx="121" cy="112" r="6" fill="#e8553d" stroke="#592a35" strokeWidth="2" />
        <g transform="rotate(-12 196 124)">
          <rect x="176" y="110" width="40" height="28" rx="2" fill="#fff1cb" stroke="#592a35" strokeWidth="2.5" />
          <path d="M177 111l19 14 19-14" fill="none" stroke="#592a35" strokeWidth="2" />
        </g>
        <g transform="translate(210 54) rotate(-10)">
          <circle r="28" fill="#b87579" stroke="#592a35" strokeWidth="2.5" />
          <circle r="21" fill="none" stroke="#fff1cb" strokeWidth="1.5" strokeDasharray="3 3" />
          <text y="-3" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff1cb">
            DELIVERED
          </text>
          <text y="10" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff1cb">
            HOME
          </text>
        </g>
      </svg>
      <ul className="finale-crowd">
        {(["tanuja", "ashwini", "veena", "jayesh"] as const).map((id) => (
          <li key={id}>
            <StaffFace id={id} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The end of the story: the letter is delivered to the Old Greenhouse in the
 * gali the visitor built by writing its address. All four staff come: whoever
 * is on shift speaks, whoever is asleep has left a note. The way home is here too.
 */
export function GreenhouseDelivered({ plan }: { plan: StreetPlan }) {
  const hour = useHour();
  const lines = finaleLines(hour < 0 ? 21 : hour);
  const postcard = `/api/postcard?t=${encodeURIComponent(DEMO_LOST_PATH)}&t=${encodeURIComponent(plan.address)}`;
  return (
    <section data-doorstep="delivered" data-finale="done" aria-labelledby="doorstep-title" className="counter-frame">
      <div className="counter-card grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] lg:items-center">
        <div className="lg:order-2">
          <FinaleScene />
        </div>
        <div>
          <p className="font-hand text-xl text-ink">Delivery slip, PIN {formatPin(plan.pin)}</p>
          <h3 id="doorstep-title" className="mt-1 text-3xl text-wine sm:text-4xl">
            Delivered home
          </h3>
          <p className="mt-2 max-w-xl">The Old Greenhouse has its letter, at the address you found: Chameli Gali, No. 12.</p>
          <ul className="finale-cast mt-5">
            {lines.map((l) => (
              <li key={l.who} data-finale-line={l.note ? "note" : "said"}>
                <span className="says-face" aria-hidden="true">
                  <StaffFace id={l.who} asleep={l.note} />
                </span>
                <p>
                  {l.note ? (
                    <>
                      <span className="text-pencil">{NAME[l.who]} is asleep, but left a note: </span>
                      <span className="font-hand text-lg">{l.text}</span>
                    </>
                  ) : (
                    <>
                      <strong className="text-wine">{NAME[l.who]}:</strong> {l.text}
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
          <div className="reply-letter mt-5" data-reply-letter>
            <p className="font-hand text-lg text-ink">The greenhouse wrote back:</p>
            <p className="font-hand text-xl">&ldquo;{REPLY_LETTER}&rdquo;</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/credits" className="btn btn-ink">
              Read your shift receipt
            </Link>
            <Link href="/" className="btn btn-paper">
              Back to the front counter
            </Link>
            <a href={postcard} target="_blank" rel="noopener" className="btn btn-paper">
              Get a postcard: old address and new
              <span className="sr-only"> (opens an image in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
