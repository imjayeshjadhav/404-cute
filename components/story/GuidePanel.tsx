"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { STAFF_IDS, nextStep, progress, stampsFor, type Journey, type PageId, type StaffId, type TaskId } from "@/lib/journey-model";
import { setQuietMode } from "@/lib/journey";
import { backAt, leadGuide, whoIsOn } from "@/lib/shift";
import { JOB, MISSION, NAME, PLACE, addressSoFar, canDo, deskNote, missionStatus, nextAction, staffLine } from "@/lib/story";
import { I18N, LANG_NAME, type Lang } from "@/lib/story-i18n";
import { StaffFace } from "./StaffFace";

const STAMP_NAME: Record<TaskId, string> = {
  signed: "Signed on",
  delivered: "First delivery",
  register: "The register",
  planted: "Planted",
  paid: "Postage paid",
  carrier: "Carrier found",
  finished: "Delivered home",
  secret: "A secret",
};

/** Little drawings for the route-card stamps, in strawberry ink. */
function StampArt({ task }: { task: TaskId }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (task) {
    case "delivered":
      return (
        <g {...s}>
          <rect x="8" y="13" width="24" height="16" rx="1.5" />
          <path d="M8 14l12 9 12-9" />
        </g>
      );
    case "register":
      return (
        <g {...s}>
          <path d="M10 9h17a3 3 0 0 1 3 3v19H13a3 3 0 0 1-3-3z" />
          <path d="M15 15h10M15 20h10M15 25h6" />
        </g>
      );
    case "planted":
      return (
        <g {...s}>
          <path d="M20 31V18" />
          <path d="M20 21c-6 0-9-4-9-9 6 0 9 4 9 9zM20 18c0-5 3-8 9-8 0 5-3 8-9 8z" />
          <path d="M12 31h16" />
        </g>
      );
    case "paid":
      return (
        <g {...s}>
          <path d="M20 8v22M11 31h18M9 13h22" />
          <path d="M9 13l-4 9h8zM31 13l-4 9h8z" />
        </g>
      );
    case "carrier":
      return (
        <g {...s}>
          <path d="M11 15h18l-2 15H13z" />
          <path d="M15 15a5 5 0 0 1 10 0" />
        </g>
      );
    case "finished":
      return (
        <g {...s}>
          <path d="M8 31V18l12-9 12 9v13z" />
          <path d="M15 31v-7h10v7M14 18h12" />
        </g>
      );
    default:
      return (
        <g {...s}>
          <circle cx="14" cy="20" r="5" />
          <path d="M19 20h13M28 20v5M32 20v4" />
        </g>
      );
  }
}

/** Scroll to a control on the page and put focus on it, so "Show me" really shows. */
function showMe(id: string) {
  const el = document.getElementById(id) ?? document.querySelector<HTMLElement>(`[data-target="${id}"]`);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  if (!el.matches("a, button, input, select, textarea, [tabindex]")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

/**
 * The full guide: where you are, what you can do, what to do next, and your
 * route card (stamps, the address so far, and all four staff, awake or asleep).
 * A non-modal dialog: Escape or the close button returns focus to the guide.
 */
export function GuidePanel({ open, onClose, page, hour, journey: j }: { open: boolean; onClose: () => void; page: PageId; hour: number; journey: Journey }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [talking, setTalking] = useState<StaffId | null>(null);
  const lead = leadGuide(page, hour);
  const on = whoIsOn(hour);
  const place = PLACE[page];
  const next = nextAction(j);
  const step = nextStep(j);
  const [lang, setLang] = useState<Lang>("en");
  const { done, total } = progress(j);

  useEffect(() => {
    if (open) headingRef.current?.focus();
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    }
  };

  const go = (target: string) => {
    onClose();
    window.requestAnimationFrame(() => showMe(target));
  };

  const speaker = talking ?? lead;
  const asleep = !on.includes(speaker);

  return (
    <div id="guide-panel" className="guide-panel" role="dialog" aria-modal="false" aria-labelledby="guide-title" hidden={!open} onKeyDown={onKeyDown} data-guide-panel>
      <div className="guide-sheet">
        <div className="guide-head">
          <span className="guide-head-face" aria-hidden="true">
            <StaffFace id={lead} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="guide-title" ref={headingRef} tabIndex={-1} className="text-2xl leading-tight text-wine">
              Ask {NAME[lead]}
            </h2>
            <p className="text-sm text-wine">
              On shift now: {on.map((id) => NAME[id]).join(" and ")}
            </p>
          </div>
          <button type="button" className="guide-close" onClick={onClose} aria-label="Close the guide">
            <span aria-hidden="true">&times;</span>
          </button>
        </div>

        <div className="guide-body">
          <section className="guide-mission" aria-label="Your mission">
            <p className="font-bold text-wine">{MISSION}</p>
            <p className="text-sm">{missionStatus(j)}</p>
          </section>

          <div className="guide-langs" role="group" aria-label="Language for “Where am I?” and “What next?”">
            {(Object.keys(LANG_NAME) as Lang[]).map((l) => (
              <button key={l} type="button" lang={l === "en" ? "en" : l} aria-pressed={lang === l} onClick={() => setLang(l)} data-lang={l}>
                {LANG_NAME[l]}
              </button>
            ))}
          </div>

          <section aria-labelledby="guide-where" lang={lang === "en" ? undefined : lang}>
            <h3 id="guide-where" className="guide-h">
              {lang === "en" ? "Where am I?" : I18N[lang].where}
            </h3>
            {lang === "en" ? (
              <p>
                <strong>{place.name}.</strong> {place.where}
              </p>
            ) : (
              <p className="guide-deva">{I18N[lang].places[page]}</p>
            )}
          </section>

          <section aria-labelledby="guide-can">
            <h3 id="guide-can" className="guide-h">What can I do here?</h3>
            <ul className="guide-actions">
              {canDo(page, j).map((a) => (
                <li key={a.label}>
                  <span>{a.label}</span>
                  <button type="button" className="link-pencil min-h-11 shrink-0 px-1 text-sm font-bold" onClick={() => go(a.target)}>
                    Show me
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="guide-next" lang={lang === "en" ? undefined : lang}>
            <h3 id="guide-next" className="guide-h">
              {lang === "en" ? "What next?" : I18N[lang].next}
            </h3>
            {next && step ? (
              <Link href={next.href} prefetch={false} className="btn btn-ink btn-small mt-1" onClick={onClose} data-guide-next>
                {lang === "en" ? `Next: ${next.label}` : I18N[lang].steps[step.task]}
              </Link>
            ) : (
              <p>You&rsquo;ve done everything. Come back tomorrow: your tomato will have fruit.</p>
            )}
            {lang !== "en" && (
              <p className="mt-2">
                <Link href="/" className="link-pencil font-bold" onClick={onClose}>
                  {I18N[lang].home}
                </Link>
              </p>
            )}
          </section>

          <section aria-labelledby="guide-card" className="guide-card ruled">
            <h3 id="guide-card" className="guide-h">
              Your route card <span className="font-normal text-pencil">({done} of {total} stamps)</span>
            </h3>
            <ol className="guide-stamps">
              {stampsFor(j).map((s) => (
                <li key={s.task} className="guide-stamp" data-inked={s.inked}>
                  <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
                    <StampArt task={s.task} />
                  </svg>
                  <span>{STAMP_NAME[s.task]}</span>
                  <span className="sr-only">{s.inked ? ", stamped" : ", not yet"}</span>
                </li>
              ))}
            </ol>

            <p className="guide-h mt-3">The new address, so far</p>
            <ul className="guide-address">
              {addressSoFar(j).map((c) => (
                <li key={c.clue}>
                  <span className="text-pencil">{c.clue === "pin" ? "PIN" : c.clue === "lane" ? "Lane" : "House"}:</span>{" "}
                  {c.text ? <strong className="font-hand text-lg text-wine">{c.text}</strong> : <span className="guide-blank">not found yet</span>}
                </li>
              ))}
            </ul>

            <p className="guide-h mt-3">The staff</p>
            <ul className="guide-staff">
              {STAFF_IDS.map((id) => {
                const awake = on.includes(id);
                return (
                  <li key={id}>
                    <button type="button" className="guide-staff-btn" aria-pressed={speaker === id} onClick={() => setTalking(id)} data-staff={id} data-awake={awake}>
                      <span className="guide-staff-face" aria-hidden="true">
                        <StaffFace id={id} asleep={!awake} />
                      </span>
                      <span className="font-bold">{NAME[id]}</span>
                      <span className="text-xs text-pencil">{awake ? JOB[id] : `asleep, back at ${backAt(id)}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="guide-said" aria-live="polite" data-guide-said={asleep ? "note" : "said"}>
              {asleep ? (
                <>
                  <span className="text-pencil">Note on {NAME[speaker]}&rsquo;s desk: </span>
                  <span className="font-hand text-lg">{deskNote(speaker, j)}</span>
                </>
              ) : (
                <>
                  <strong>{NAME[speaker]}:</strong> {staffLine(speaker, j)}
                </>
              )}
            </p>
          </section>
        </div>

        <div className="guide-foot">
          <button type="button" className="link-pencil min-h-11 px-1 text-sm font-bold" aria-pressed={j.quiet} onClick={() => setQuietMode(!j.quiet)}>
            {j.quiet ? "Story prompts: off (just looking around)" : "Just looking around? Turn story prompts off"}
          </button>
        </div>
      </div>
    </div>
  );
}
