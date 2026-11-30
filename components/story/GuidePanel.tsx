"use client";

import Link from "next/link";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { cluesFound, isDone, type Journey, type PageId } from "@/lib/journey-model";
import { setQuietMode } from "@/lib/journey";
import { leadGuide, whoIsOn } from "@/lib/shift";
import { NAME, PLACE, addressSoFar, canDo, missionStatus, nextAction } from "@/lib/story";
import { StaffFace } from "./StaffFace";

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
 * The guide: three questions and nothing else. Where am I, what can I do
 * here, and what next (with the lines of the address found so far). A
 * non-modal dialog: Escape or the close button returns focus to the guide.
 */
export function GuidePanel({
  open,
  onClose,
  page,
  hour,
  journey: j,
  greenhouseStreet,
}: {
  open: boolean;
  onClose: () => void;
  page: PageId;
  hour: number;
  journey: Journey;
  greenhouseStreet: boolean;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lead = leadGuide(page, hour);
  const on = whoIsOn(hour);
  const place = PLACE[page];
  const next = nextAction(j);
  const started = isDone(j, "delivered");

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
            <p className="text-sm text-wine">On shift now: {on.map((id) => NAME[id]).join(" and ")}</p>
          </div>
          <button type="button" className="guide-close" onClick={onClose} aria-label="Close the guide">
            <span aria-hidden="true">&times;</span>
          </button>
        </div>

        <div className="guide-body">
          <section aria-labelledby="guide-where">
            <h3 id="guide-where" className="guide-h">
              Where am I?
            </h3>
            <p>
              <strong>{greenhouseStreet ? "Chameli Gali" : place.name}.</strong>{" "}
              {greenhouseStreet ? "The Old Greenhouse's new lane: the address you wrote, laid out as a gali." : place.where}
            </p>
          </section>

          <section aria-labelledby="guide-can">
            <h3 id="guide-can" className="guide-h">
              What can I do here?
            </h3>
            <ul className="guide-actions">
              {canDo(page, j, greenhouseStreet).map((a) => (
                <li key={a.label}>
                  <span>{a.label}</span>
                  <button type="button" className="link-pencil min-h-11 shrink-0 px-1 text-sm font-bold" onClick={() => go(a.target)}>
                    Show me
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="guide-next">
            <h3 id="guide-next" className="guide-h">
              What next?
            </h3>
            <p className="text-sm">{missionStatus(j)}</p>
            {next ? (
              <Link href={next.href} prefetch={false} className="btn btn-ink btn-small mt-2" onClick={onClose} data-guide-next>
                {next.label}
              </Link>
            ) : (
              <p>You&rsquo;ve done everything. Come back after dark: the staff change shifts, and the lamps come on.</p>
            )}
            {started && !isDone(j, "finished") && (
              <ul className="guide-address mt-3" aria-label="The new address, so far">
                {addressSoFar(j).map((c) => (
                  <li key={c.clue}>
                    <span className="text-pencil">{c.label}:</span>{" "}
                    {c.text ? <strong className="font-hand text-lg text-wine">{c.text}</strong> : <span className="guide-blank">not found yet</span>}
                  </li>
                ))}
              </ul>
            )}
            {started && cluesFound(j).length === 3 && !isDone(j, "addressed") && next?.task !== "addressed" && (
              <Link href="/#envelope" className="link-pencil mt-2 inline-block font-bold" onClick={onClose}>
                Write it on the envelope
              </Link>
            )}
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
