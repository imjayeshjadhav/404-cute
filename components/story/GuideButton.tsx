"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_LOST_PATH } from "@/lib/sections";
import { isDone, isGreenhouseAddress, pageFromPath, type PageId, type TaskId } from "@/lib/journey-model";
import { OPEN_GUIDE_EVENT, TASK_EVENT, markWelcomed, recordPageSeen } from "@/lib/journey";
import { useHour, useStory } from "@/lib/hooks";
import { leadGuide } from "@/lib/shift";
import { NAME, arrive, taskDone, welcome, type Line } from "@/lib/story";
import { StaffFace } from "./StaffFace";

// The panel (route card, all four staff, every line) loads only when first opened.
const GuidePanel = dynamic(() => import("./GuidePanel").then((m) => m.GuidePanel), { ssr: false });

/** The task each page is about, for the "no interaction" hint. */
const PAGE_TASK: Partial<Record<PageId, TaskId>> = { stamps: "lane", parcels: "house", rates: "pin" };

const DAY = 20 * 60 * 60 * 1000;
const IDLE_MS = 40_000;
const BUBBLE_MS = 6_500;

type Bubble = { kind: "welcome"; line: Line } | { kind: "say"; line: Line };

/**
 * The guide in the bottom-right corner of every page: whoever is on shift by
 * the visitor's own clock. It speaks at most once per page per day, never
 * interrupts the 404 before the letter is delivered, and is silent in "Just
 * looking around" mode. Click it any time for the full guide.
 */
export function GuideButton() {
  const pathname = usePathname();
  const page = pageFromPath(pathname);
  const hour = useHour();
  const j = useStory();
  const lead = leadGuide(page, hour < 0 ? 20 : hour);

  const [open, setOpen] = useState(false);
  const [everOpened, setEverOpened] = useState(false);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [dot, setDot] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const latest = useRef({ j, lead, hour, open, page });
  useEffect(() => {
    latest.current = { j, lead, hour, open, page };
  });

  // Arriving on a page: one line, once per page per day. Never on the 404 before delivery
  // (the gali's own Jayesh is already talking), never in quiet mode.
  useEffect(() => {
    if (hour < 0) return;
    const { j: now } = latest.current;
    const seenAt = now.seen[page] ?? 0;
    recordPageSeen(page);
    if (now.quiet) return;
    const show = window.setTimeout(() => {
      const { j: cur, lead: who, hour: h } = latest.current;
      if (page === "home" && !cur.welcomed) {
        setBubble({ kind: "welcome", line: { who, text: welcome(who) } });
        return;
      }
      // On a 404 the gali's own speaker is the one voice: the corner guide stays quiet.
      if (page === "gali") return;
      if (Date.now() - seenAt < DAY) return;
      setBubble({ kind: "say", line: { who, text: arrive(page, who, cur, h) } });
    }, 700);
    return () => window.clearTimeout(show);
    // Runs once per page (and once the hour is known), not on every journey change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hour < 0]);

  // Speech bubbles fade on their own; the welcome waits for an answer.
  useEffect(() => {
    if (!bubble || bubble.kind === "welcome") return;
    const t = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => window.clearTimeout(t);
  }, [bubble]);

  // A task done anywhere on the site: say so once.
  useEffect(() => {
    const onTask = (e: Event) => {
      const task = (e as CustomEvent<TaskId>).detail;
      const { j: cur, open: isOpen, page: here } = latest.current;
      // The gali shows its own moments (hand-back, secret, delivery): one voice on a 404.
      if (here === "gali" || (cur.quiet && task !== "finished")) return;
      if (!isOpen) {
        setBubble({ kind: "say", line: taskDone(task, cur) });
        setDot(true);
      }
    };
    window.addEventListener(TASK_EVENT, onTask);
    return () => window.removeEventListener(TASK_EVENT, onTask);
  }, []);

  // No interaction for a while, and this page's task not done: a small dot. No pop-up.
  useEffect(() => {
    const task = PAGE_TASK[page];
    if (!task) return;
    let fired = false;
    let t = 0;
    const arm = () => {
      window.clearTimeout(t);
      if (fired) return;
      t = window.setTimeout(() => {
        const cur = latest.current.j;
        if (!cur.quiet && !isDone(cur, task)) {
          fired = true;
          setDot(true);
        }
      }, IDLE_MS);
    };
    arm();
    const opts = { passive: true } as const;
    window.addEventListener("pointerdown", arm, opts);
    window.addEventListener("keydown", arm, opts);
    window.addEventListener("scroll", arm, opts);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
      window.removeEventListener("scroll", arm);
    };
  }, [page]);

  const toggle = () => {
    setOpen((o) => !o);
    setEverOpened(true);
    setBubble(null);
    setDot(false);
  };

  // Other controls (the gali dock on phones) can open the guide too.
  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setEverOpened(true);
      setBubble(null);
      setDot(false);
    };
    window.addEventListener(OPEN_GUIDE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_GUIDE_EVENT, onOpen);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    window.requestAnimationFrame(() => {
      // Back to whichever "ask" control is showing (on phones in the gali, the dock's).
      const fab = buttonRef.current;
      if (fab && fab.offsetParent !== null) fab.focus();
      else document.querySelector<HTMLElement>("[data-dock-guide]")?.focus();
    });
  }, []);

  const answerWelcome = () => {
    markWelcomed();
    setBubble(null);
  };

  const label = `Ask ${NAME[lead]}${dot ? " (something new)" : ""}`;

  return (
    <div className="guide" data-guide data-on-gali={page === "gali" ? "" : undefined}>
      {bubble && !open && (
        <div className="guide-bubble paper" role="status" aria-live="polite" data-guide-bubble={bubble.kind}>
          {bubble.kind === "welcome" ? (
            <>
              <p className="guide-line">
                <strong className="guide-who">{NAME[bubble.line.who]}:</strong> {bubble.line.text}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={DEMO_LOST_PATH} prefetch={false} className="btn btn-ink btn-small" onClick={answerWelcome}>
                  Start the search
                </Link>
                <button type="button" className="btn btn-paper btn-small" onClick={answerWelcome}>
                  Not now
                </button>
              </div>
            </>
          ) : (
            <p className="guide-line">
              <strong className="guide-who">{NAME[bubble.line.who]}:</strong> {bubble.line.text}
            </p>
          )}
          <button type="button" className="guide-bubble-x" onClick={() => setBubble(null)} aria-label="Dismiss">
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      )}

      {everOpened && <GuidePanel open={open} onClose={close} page={page} hour={Math.max(0, hour)} journey={j} greenhouseStreet={isGreenhouseAddress(pathname ?? "")} />}

      <button
        ref={buttonRef}
        type="button"
        className="guide-fab"
        aria-expanded={open}
        aria-controls="guide-panel"
        aria-label={label}
        title={label}
        onClick={toggle}
        data-guide-button={lead}
      >
        <span className="guide-face" aria-hidden="true">
          {hour >= 0 ? <StaffFace id={lead} /> : null}
        </span>
        <span className="guide-tag" aria-hidden="true">
          Ask {NAME[lead]}
        </span>
        {dot && <span className="guide-dot" aria-hidden="true" />}
      </button>
    </div>
  );
}
