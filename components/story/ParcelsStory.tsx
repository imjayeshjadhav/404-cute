"use client";

import Link from "next/link";
import { useState } from "react";
import { isDone, missingForFinale, type Missing } from "@/lib/journey-model";
import { completeTask } from "@/lib/journey";
import { useHour, useStory } from "@/lib/hooks";
import { NAME, REPLY_LETTER, addressSoFar, finaleLines, missingLine } from "@/lib/story";
import { Says } from "./Says";
import { StaffFace } from "./StaffFace";

const WHERE: Record<Missing, { href: string; label: string }> = {
  lane: { href: "/stamps", label: "Tanuja's register" },
  house: { href: "/parcels#shelf-title", label: "the seed shelf" },
  pin: { href: "/rates", label: "Veena's balance" },
  carrier: { href: "/staff", label: "the staff rota" },
};

/**
 * The finale picture: the Old Greenhouse, now a little glass house in
 * Ashwini's planter, with the tomato inside, the letter tucked against it, a
 * "delivered home" wax seal, and all four staff gathered round. Decorative:
 * every word of the scene is in the text beside it.
 */
function FinaleScene() {
  return (
    <div className="finale-scene" aria-hidden="true">
      <svg viewBox="0 0 260 210" className="w-full" focusable="false">
        {/* the planter */}
        <path d="M40 150h180l-14 52H54z" fill="#b8532e" stroke="#592a35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M34 140h192v14H34z" fill="#c9653c" stroke="#592a35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M70 172h120" stroke="#592a35" strokeWidth="2" strokeDasharray="5 6" opacity="0.5" />
        {/* the little greenhouse */}
        <path d="M78 140V82l52-34 52 34v58" fill="rgb(255 241 203 / 0.55)" stroke="#592a35" strokeWidth="3" strokeLinejoin="round" />
        <path d="M130 48v92M78 104h104M104 66v74M156 66v74" stroke="#592a35" strokeWidth="1.8" opacity="0.55" />
        <path d="M86 88l14-9" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        {/* the tomato plant inside */}
        <path d="M130 140v-44" stroke="#256b3e" strokeWidth="4" strokeLinecap="round" />
        <g fill="#256b3e" stroke="#163f25" strokeWidth="1.5">
          <ellipse cx="118" cy="122" rx="11" ry="5" transform="rotate(-25 118 122)" />
          <ellipse cx="142" cy="116" rx="11" ry="5" transform="rotate(25 142 116)" />
          <ellipse cx="120" cy="102" rx="9" ry="4.5" transform="rotate(-30 120 102)" />
        </g>
        <circle cx="140" cy="100" r="8" fill="#e8553d" stroke="#592a35" strokeWidth="2" />
        <circle cx="121" cy="112" r="6" fill="#e8553d" stroke="#592a35" strokeWidth="2" />
        {/* the letter, delivered, leaning on the glass */}
        <g transform="rotate(-12 196 124)">
          <rect x="176" y="110" width="40" height="28" rx="2" fill="#fff1cb" stroke="#592a35" strokeWidth="2.5" />
          <path d="M177 111l19 14 19-14" fill="none" stroke="#592a35" strokeWidth="2" />
        </g>
        {/* the wax seal */}
        <g transform="translate(210 54) rotate(-10)">
          <circle r="28" fill="#b87579" stroke="#592a35" strokeWidth="2.5" />
          <circle r="21" fill="none" stroke="#fff1cb" strokeWidth="1.5" strokeDasharray="3 3" />
          <text y="-3" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff1cb">DELIVERED</text>
          <text y="10" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff1cb">HOME</text>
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
 * Chapter 3 and the finale, at Ashwini's shop. Before the clue: what to plant.
 * With every clue and a carrier: hand the letter to the planter, and everyone
 * gathers. Never blocks: missing pieces are listed kindly, with links.
 */
export function ParcelsStory() {
  const j = useStory();
  const hour = useHour();
  const [tried, setTried] = useState(false);
  const missing = missingForFinale(j);
  const finished = isDone(j, "finished");
  const planted = isDone(j, "planted");

  if (finished) {
    return (
      <section id="deliver-greenhouse" tabIndex={-1} aria-labelledby="finale-title" className="counter-frame" data-finale="done">
        <div className="counter-card grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:items-center">
          <div className="lg:order-2">
            <FinaleScene />
          </div>
          <div>
          <p className="font-hand text-xl text-ink">Delivered home</p>
          <h2 id="finale-title" className="text-3xl text-wine sm:text-4xl">
            The Old Greenhouse has its letter
          </h2>
          <ul className="finale-cast mt-5">
            {finaleLines(j, Math.max(0, hour)).map((l, i) => (
              <li key={i}>
                <span className="says-face" aria-hidden="true">
                  <StaffFace id={l.who} />
                </span>
                <p>
                  <strong className="text-wine">{NAME[l.who]}:</strong> {l.text}
                </p>
              </li>
            ))}
          </ul>
          <div className="reply-letter mt-5">
            <p className="font-hand text-lg text-ink">The greenhouse wrote back:</p>
            <p className="font-hand text-xl">&ldquo;{REPLY_LETTER}&rdquo;</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/credits" className="btn btn-ink">
              Read your shift receipt
            </Link>
            <a href="/api/postcard?path=/the-old-greenhouse&to=parcels" target="_blank" rel="noopener" className="btn btn-paper">
              Get a postcard of the delivery
              <span className="sr-only"> (opens an image in a new tab)</span>
            </a>
          </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="deliver-greenhouse" tabIndex={-1} aria-labelledby="finale-title" className="counter-frame" data-finale={missing.length ? "waiting" : "ready"}>
      <div className="counter-card">
        <p className="font-hand text-xl text-ink">Ashwini&rsquo;s counter</p>
        <h2 id="finale-title" className="text-2xl text-wine sm:text-3xl">
          {planted ? "The Old Greenhouse tomato" : "A seed from a dead letter"}
        </h2>
        <Says who="ashwini" className="mt-3">
          {planted
            ? missing.length
              ? "Its label says “grown at: the planter, Seeds & Parcels”. So the greenhouse is… my planter? Clue two."
              : "You've found it all. Hand the letter to the planter. Gently!"
            : "Plant the “Old greenhouse tomato” (last packet on the shelf), then read its label when it sprouts. It takes six seconds. Gently!"}
        </Says>

        <p className="mt-4 font-bold">The new address, so far</p>
        <ul className="mt-1">
          {addressSoFar(j).map((c) => (
            <li key={c.clue}>
              <span className="text-pencil">{c.clue === "pin" ? "PIN" : c.clue === "lane" ? "Lane" : "House"}:</span>{" "}
              {c.text ? <strong className="font-hand text-lg text-wine">{c.text}</strong> : <span className="italic text-pencil">not found yet</span>}
            </li>
          ))}
          <li>
            <span className="text-pencil">Carrier:</span> {j.carrier ? <strong>{NAME[j.carrier]}</strong> : <span className="italic text-pencil">not yet</span>}
          </li>
        </ul>

        <button
          type="button"
          className="btn btn-ink mt-5"
          data-deliver-greenhouse
          onClick={() => {
            setTried(true);
            if (missing.length === 0) completeTask("finished");
          }}
        >
          Deliver the letter to the Old Greenhouse
        </button>
        <div aria-live="polite">
          {tried && missing.length > 0 && (
            <div className="mt-3" data-finale-missing>
              <p className="font-bold text-wine">{missingLine(missing)}</p>
              <ul className="mt-1 flex flex-wrap gap-x-4">
                {missing.map((m) => (
                  <li key={m}>
                    <Link href={WHERE[m].href} className="link-pencil font-bold">
                      Go to {WHERE[m].label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
