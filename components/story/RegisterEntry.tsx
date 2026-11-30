"use client";

import Link from "next/link";
import { useState } from "react";
import { CLUE_TEXT, isDone } from "@/lib/journey-model";
import { completeTask } from "@/lib/journey";
import { useStory } from "@/lib/hooks";
import { LANES, LANE_RIDDLE } from "@/lib/story";
import { Says } from "./Says";

/** A small drawing of each lane's signature plant, so the riddle can be solved by looking too. */
function LaneArt({ id }: { id: string }) {
  const s = { stroke: "#592a35", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (id === "neem")
    return (
      <g {...s}>
        <path d="M40 74V38" fill="none" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <path d={`M40 ${66 - i * 9}q-14 -2 -18 -10`} fill="none" />
            <ellipse cx={24} cy={57 - i * 9} rx="6" ry="2.6" fill="#4f8a3c" transform={`rotate(-30 24 ${57 - i * 9})`} />
            <path d={`M40 ${64 - i * 9}q14 -2 18 -10`} fill="none" />
            <ellipse cx={56} cy={55 - i * 9} rx="6" ry="2.6" fill="#4f8a3c" transform={`rotate(30 56 ${55 - i * 9})`} />
          </g>
        ))}
      </g>
    );
  if (id === "chameli")
    return (
      <g {...s}>
        <path d="M40 76c-8-14 10-20 0-34s8-18 2-28" fill="none" stroke="#256b3e" />
        {[
          [30, 52],
          [50, 40],
          [34, 28],
          [48, 62],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((d) => (
              <ellipse key={d} cx="0" cy="-5" rx="2.6" ry="5" fill="#fffdf3" transform={`rotate(${d})`} />
            ))}
            <circle r="1.8" fill="#f2d26a" stroke="none" />
          </g>
        ))}
      </g>
    );
  return (
    <g {...s}>
      <path d="M40 76V44M40 52l-14-12M40 48l14-12" fill="none" />
      {[
        [22, 44],
        [36, 40],
        [52, 42],
        [60, 52],
      ].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y}q2 10 -4 18`} fill="none" stroke="#8a5a2b" strokeWidth="4" />
      ))}
      <ellipse cx="40" cy="30" rx="18" ry="9" fill="#5f9440" />
    </g>
  );
}

/**
 * Chapter 2 at Your Mohalla: Tanuja's register. The Old Greenhouse's entry is
 * smudged; her riddle points to the lane. One right answer (Chameli: jasmine,
 * sweet after dark), two kindly corrected wrong ones.
 */
export function RegisterEntry() {
  const j = useStory();
  const found = isDone(j, "lane");
  const [reply, setReply] = useState<string | null>(null);
  if (j.quiet && !found) return null;

  return (
    <section id="register" tabIndex={-1} aria-labelledby="register-title" className="counter-frame" data-register={found ? "found" : "open"}>
      <div className="counter-card">
        <p className="font-hand text-xl text-ink">The Old Greenhouse, line one: the lane</p>
        <h2 id="register-title" className="text-2xl text-wine sm:text-3xl">
          {found ? "Moved to Chameli Gali" : "A smudged entry in the register"}
        </h2>

        {found ? (
          <>
            <p className="register-entry mt-3" data-register-entry>
              The Old Greenhouse. Moved to <strong>{CLUE_TEXT.lane}</strong>. <span className="text-pencil">(pencil, T.)</span>
            </p>
            <Says who="tanuja" className="mt-3">
              Chameli is jasmine: sweet after dark. That&rsquo;s your lane. Ashwini knows the house number, at Seeds &amp; Parcels.
            </Says>
            <Link href="/parcels" className="link-pencil mt-3 inline-block font-bold">
              Go to Seeds &amp; Parcels
            </Link>
          </>
        ) : (
          <>
            <Says who="tanuja" className="mt-3">
              I wrote where it went, then spilt chai on it. All I remember: &ldquo;{LANE_RIDDLE}&rdquo; Which lane is it?
            </Says>
            <ul className="lane-cards mt-4" aria-label="Three lanes in the register">
              {LANES.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    className="lane-card"
                    data-lane={l.id}
                    onClick={() => {
                      setReply(l.reply);
                      if (l.right) completeTask("lane");
                    }}
                  >
                    <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false">
                      <LaneArt id={l.id} />
                    </svg>
                    <span className="font-[family-name:var(--font-display)] text-lg text-wine">{l.name}</span>
                    <span className="text-sm text-pencil">{l.note}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div aria-live="polite" data-lane-reply>
              {reply && (
                <Says who="tanuja" className="mt-4">
                  {reply}
                </Says>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
