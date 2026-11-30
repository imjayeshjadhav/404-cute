"use client";

import { useState } from "react";
import { EXPRESS_FEE, MAX_QTY, MAX_TOLAS, RATES, formatAnnas, quote } from "@/lib/data/rates";
import { completeTask } from "@/lib/journey";
import { useStory } from "@/lib/hooks";
import { CLUE_TEXT, PIN_TOLAS, isDone } from "@/lib/journey-model";
import { Says } from "@/components/story/Says";

/** The brass balance: the left pan holds your parcel and sinks as it gets heavier. */
function Balance({ tolas, ok }: { tolas: number; ok: boolean }) {
  const angle = -Math.min(tolas / MAX_TOLAS, 1.3) * 12;
  return (
    <svg viewBox="0 0 320 240" className="mx-auto w-full max-w-md" role="img" aria-label={`A brass balance holding ${tolas} tolas${ok ? "" : ", too much for the tube"}.`}>
      <path d="M160 40V214" stroke="#a87b1f" strokeWidth="9" strokeLinecap="round" />
      <path d="M110 220H210" stroke="#a87b1f" strokeWidth="12" strokeLinecap="round" />
      <circle cx="160" cy="40" r="9" fill="#d9a441" stroke="#3b271c" strokeWidth="3" />
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "160px 56px", transition: "transform 600ms cubic-bezier(0.34,1.56,0.64,1)" }}>
        <path d="M44 56H276" stroke="#d9a441" strokeWidth="8" strokeLinecap="round" />
        <circle cx="44" cy="56" r="6" fill="#a87b1f" />
        <circle cx="276" cy="56" r="6" fill="#a87b1f" />
        {/* left pan: the parcel */}
        <g style={{ transform: `rotate(${-angle}deg)`, transformOrigin: "44px 56px", transition: "transform 600ms cubic-bezier(0.34,1.56,0.64,1)" }}>
          <path d="M44 56L12 130M44 56L76 130" stroke="#6d6461" strokeWidth="2" />
          <path d="M6 130Q44 176 82 130Z" fill="#d9a441" stroke="#3b271c" strokeWidth="3" />
          {tolas > 0 && <rect x="26" y="102" width="36" height="28" rx="3" fill="#fff1cb" stroke="#c21e46" strokeWidth="3" />}
          {tolas > 0 && <path d="M26 102L44 118L62 102" fill="none" stroke="#c21e46" strokeWidth="2.5" />}
          {tolas > 8 && <rect x="14" y="116" width="26" height="14" rx="2" fill="#f7a1b5" stroke="#3b271c" strokeWidth="2" />}
        </g>
        {/* right pan: the limit weights */}
        <g style={{ transform: `rotate(${-angle}deg)`, transformOrigin: "276px 56px", transition: "transform 600ms cubic-bezier(0.34,1.56,0.64,1)" }}>
          <path d="M276 56L244 130M276 56L308 130" stroke="#6d6461" strokeWidth="2" />
          <path d="M238 130Q276 176 314 130Z" fill="#d9a441" stroke="#3b271c" strokeWidth="3" />
          <rect x="258" y="108" width="36" height="22" rx="3" fill="#5a3e2e" stroke="#3b271c" strokeWidth="2" />
          <text x="276" y="124" textAnchor="middle" fontSize="12" fill="#fff1cb" fontWeight="700">
            {MAX_TOLAS}
          </text>
        </g>
      </g>
    </svg>
  );
}

/**
 * Veena's balance and price board. Put things on the balance and the board
 * does the sums from the real price list (lib/data/rates.ts): quantities,
 * the weight limit, the express fee, and items the post office refuses.
 */
export function RateScale() {
  // The greenhouse letter is already on the balance: a letter to a page that moved (free, always).
  const [qty, setQty] = useState<Record<string, number>>({ "moved-letter": 1 });
  const [refusal, setRefusal] = useState("");
  const story = useStory();
  const found = isDone(story, "pin");
  const [express, setExpress] = useState(false);
  const lines = Object.entries(qty).map(([id, n]) => ({ id, qty: n }));
  const q = quote(lines, express);

  const change = (id: string, delta: number) =>
    setQty((cur) => ({ ...cur, [id]: Math.min(MAX_QTY, Math.max(0, (cur[id] ?? 0) + delta)) }));

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
      <section aria-labelledby="balance-title">
        <h2 id="balance-title" className="text-3xl text-wine">
          The balance
        </h2>
        <p className="mt-1 text-pencil">Add things to the left pan. The right pan holds the limit: {MAX_TOLAS} tolas to a parcel.</p>
        <div className="paper mt-4 rounded-3xl p-4 sm:p-6">
          <Balance tolas={q.tolas} ok={q.ok} />
          <p className="mt-2 text-center font-hand text-2xl text-ink" aria-live="polite">
            {q.tolas} of {MAX_TOLAS} tolas
          </p>
        </div>
      </section>

      <section aria-labelledby="board-title">
        <h2 id="board-title" className="text-3xl text-wine">
          The price board
        </h2>
        <ul className="wood mt-4 divide-y divide-cream/20 rounded-2xl px-4 py-2 text-cream">
          {RATES.map((r) => {
            const n = qty[r.id] ?? 0;
            return (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3">
                <div>
                  <p className="font-[family-name:var(--font-display)] text-lg">{r.name}</p>
                  <p className="text-sm text-cream/85">
                    {r.tolas} {r.tolas === 1 ? "tola" : "tolas"}, {r.refused ? "refused" : formatAnnas(r.annas)}. {r.note}
                  </p>
                </div>
                <div className="flex items-center gap-2" role="group" aria-label={`Quantity of ${r.name}`}>
                  <button type="button" className="btn btn-paper btn-small !min-w-11 !px-0" onClick={() => change(r.id, -1)} disabled={n === 0} aria-label={`Remove one ${r.name}`}>
                    <span aria-hidden="true">&minus;</span>
                  </button>
                  <span className="w-7 text-center text-lg font-bold" aria-live="polite">
                    {n}
                  </span>
                  <button type="button" className="btn btn-paper btn-small !min-w-11 !px-0" onClick={() => change(r.id, 1)} disabled={n >= MAX_QTY} aria-label={`Add one ${r.name}`}>
                    <span aria-hidden="true">+</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <label className="mt-4 flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" checked={express} onChange={(e) => setExpress(e.target.checked)} className="h-5 w-5 accent-[#c21e46]" />
          Arrive by next dusk (+{formatAnnas(EXPRESS_FEE)}, on anything that isn&rsquo;t free)
        </label>

        <div className="paper mt-4 rounded-2xl p-5" aria-live="polite">
          <p className="font-hand text-xl text-ink">Your parcel</p>
          {q.lines.length === 0 ? (
            <p className="text-pencil">Nothing on the balance yet.</p>
          ) : (
            <ul className="mt-1">
              {q.lines.map((l) => (
                <li key={l.item.id} className="flex justify-between gap-4 border-b border-dotted border-soil/40 py-1">
                  <span>
                    {l.qty} &times; {l.item.name}
                  </span>
                  <span className="font-bold">{formatAnnas(l.annas)}</span>
                </li>
              ))}
              {q.express && (
                <li className="flex justify-between gap-4 border-b border-dotted border-soil/40 py-1">
                  <span>Next-dusk delivery</span>
                  <span className="font-bold">{formatAnnas(EXPRESS_FEE)}</span>
                </li>
              )}
            </ul>
          )}
          <p className="mt-3 text-2xl font-bold text-wine">Total: {q.lines.length === 0 ? "nothing yet" : formatAnnas(q.annas)}</p>
          {q.problems.length > 0 && (
            <div className="mt-3" role="alert">
              <ul className="space-y-1 font-bold text-ink-deep">
                {q.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/*
          The story's third line: the PIN. Veena only reads it out when the balance shows
          exactly the weight the Old Greenhouse always sent, using the real sums above.
        */}
        {(!story.quiet || found) && (
          <div className="counter-frame mt-5" data-pin-puzzle={found ? "found" : "open"}>
            <div className="counter-card">
              <p className="font-hand text-xl text-ink">The Old Greenhouse, line three: the PIN</p>
              {found ? (
                <div className="chit mt-2" data-chit>
                  <p>Read out by Veena from her book:</p>
                  <p>
                    <strong className="font-hand text-2xl text-wine">{CLUE_TEXT.pin}</strong>
                  </p>
                  <p className="mt-1 text-sm text-pencil">Write it on the envelope at the front counter, with the lane and the house.</p>
                </div>
              ) : (
                <>
                  <Says who="veena" className="mt-2">
                    The greenhouse always sent parcels of exactly {PIN_TOLAS} tolas. Make my balance read {PIN_TOLAS}, nothing that wriggles, and I&rsquo;ll
                    read you its PIN.
                  </Says>
                  <button
                    type="button"
                    id="read-pin"
                    className="btn btn-ink mt-4"
                    onClick={() => {
                      const off = q.tolas - PIN_TOLAS;
                      if (!q.ok) setRefusal(`Not with that on my balance. ${q.problems[0]}`);
                      else if (off !== 0) setRefusal(`${q.tolas} ${q.tolas === 1 ? "tola" : "tolas"}. ${off > 0 ? `Take ${off} off` : `Add ${-off} more`}: I need exactly ${PIN_TOLAS}.`);
                      else {
                        setRefusal("");
                        completeTask("pin");
                      }
                    }}
                  >
                    Ask Veena to read the PIN
                  </button>
                  <div aria-live="polite">
                    {refusal && (
                      <Says who="veena" className="mt-3">
                        {refusal}
                      </Says>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
