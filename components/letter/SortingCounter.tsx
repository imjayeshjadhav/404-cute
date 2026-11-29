"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  animate,
  domMax,
  m,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { SECTIONS, SECTION_BY_ID, type SectionId } from "@/lib/sections";
import { caseNumber, sortLetter } from "@/lib/sorter";
import {
  cancelLine,
  explainGuess,
  greeting,
  holdingLine,
  lampLine,
  sortedLine,
  tenantNote,
  wrongLine,
} from "@/lib/marlo";
import { awardStamp, getSoundPref, recordVisit, setSoundPref, STAMPS, type StampId } from "@/lib/keepsakes";
import { playBell, playRattle, playRustle, playThunk } from "@/lib/sound";
import { Marlo, type MarloMood } from "@/components/art/Marlo";
import { Stamp } from "@/components/art/Stamp";
import { BurrowMap } from "@/components/art/BurrowMap";
import { PencilCircle, Postmark } from "@/components/art/Postmark";
import { describeRoute, routeToPage } from "@/lib/burrow";

type Phase = "idle" | "holding" | "flying" | "sorted";

const spring = { type: "spring", stiffness: 420, damping: 30 } as const;

/**
 * Other lost letters in Marlo's bag. "Sort another letter" hands you the
 * next one, each with its own address, drawer and tenant note, so the
 * game is not the same on the second go.
 */
const MAILBAG = [
  "/rates/for-a-very-heavy-worm",
  "/staff/the-mole-who-left",
  "/stamps/pims-missing-album",
  "/credits-and-thank-yous",
  "/seed-packet/moonflowers",
];

function scrollToIfNeeded(el: HTMLElement | null, smooth: boolean, force = false) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const visible = r.top >= 0 && r.bottom <= window.innerHeight;
  if (force || !visible) el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
}

/**
 * The one delivery: pick up the lost letter (drag, tap or keyboard) and
 * post it into a pigeonhole. Every pigeonhole is a real page of the site.
 */
export function SortingCounter({
  address: initialAddress,
  hero,
}: {
  address: string;
  /** Server-rendered headline block, and the links that sit under it. */
  hero: { top: ReactNode; actions: ReactNode };
}) {
  const [address, setAddress] = useState(initialAddress);
  const [bagIndex, setBagIndex] = useState(0);
  const caseNo = caseNumber(address);
  const fromBag = address !== initialAddress;
  const outcome = useMemo(() => sortLetter(address), [address]);
  const bestId = outcome.best.id;
  const reduce = useReducedMotion();

  const [visits, setVisits] = useState(1);
  const [phase, setPhase] = useState<Phase>("idle");
  const [chosen, setChosen] = useState<SectionId | null>(null);
  const [rattling, setRattling] = useState<SectionId | null>(null);
  const [hovered, setHovered] = useState<SectionId | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [lamp, setLamp] = useState(false);
  const [sound, setSound] = useState(false);
  const [said, setSaid] = useState(() => greeting(1, sortLetter(initialAddress).confident));
  const [earned, setEarned] = useState<StampId | null>(null);
  const [dragging, setDragging] = useState(false);
  const [today, setToday] = useState("");

  const soundRef = useRef(false);
  const justDragged = useRef(false);
  const letterRef = useRef<HTMLDivElement>(null);
  const drawerRefs = useRef<Partial<Record<SectionId, HTMLButtonElement | null>>>({});
  const announceRef = useRef<HTMLParagraphElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const opacity = useMotionValue(1);
  const rotate = useTransform(x, [-240, 0, 240], [-10, -2, 10]);

  // Visit bookkeeping happens once, on the client only.
  useEffect(() => {
    const v = recordVisit();
    const pref = getSoundPref();
    soundRef.current = pref;
    let stamp: StampId | null = null;
    if (v >= 2 && awardStamp("lost-again")) stamp = "lost-again";
    if (v >= 3 && awardStamp("regular")) stamp = "regular";
    const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    // Sync client-only state (localStorage, today's date) after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisits(v);
    setSound(pref);
    setSaid(greeting(v, sortLetter(initialAddress).confident));
    setToday(date);
    if (stamp) setEarned(stamp);
  }, [initialAddress]);

  const sfx = useCallback((fn: () => void) => {
    if (soundRef.current) fn();
  }, []);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    soundRef.current = next;
    setSoundPref(next);
    if (next) playBell();
  };

  const pickUp = useCallback(() => {
    setPhase("holding");
    setSaid(holdingLine(outcome.confident));
    sfx(playRustle);
    // On a phone the wall sits below the letter: bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => scrollToIfNeeded(wallRef.current, !reduce), 120);
    }
  }, [sfx, reduce, outcome.confident]);

  const putDown = useCallback(() => {
    setPhase("idle");
    setSaid(cancelLine());
    animate(x, 0, spring);
    animate(y, 0, spring);
  }, [x, y]);

  const flyInto = useCallback(
    async (id: SectionId) => {
      const letter = letterRef.current;
      const drawer = drawerRefs.current[id];
      if (reduce || !letter || !drawer) {
        opacity.set(0.35);
        return;
      }
      const lr = letter.getBoundingClientRect();
      const dr = drawer.getBoundingClientRect();
      // Rest position = current rect minus the current drag offset.
      const restX = lr.left - x.get() + lr.width / 2;
      const restY = lr.top - y.get() + lr.height / 2;
      const tx = dr.left + dr.width / 2 - restX;
      const ty = dr.top + dr.height / 2 - restY;
      await Promise.all([
        animate(x, tx, { duration: 0.45, ease: [0.22, 1, 0.36, 1] }),
        animate(y, ty, { duration: 0.45, ease: [0.22, 1, 0.36, 1] }),
        animate(scale, 0.22, { duration: 0.45, ease: "easeIn" }),
      ]);
      await animate(opacity, 0, { duration: 0.12 });
    },
    [opacity, reduce, scale, x, y],
  );

  const deliver = useCallback(
    async (id: SectionId) => {
      if (phase === "flying" || phase === "sorted") return;
      const accepted = !outcome.confident || id === bestId;
      if (!accepted) {
        const n = attempts + 1;
        setAttempts(n);
        setRattling(id);
        setSaid(wrongLine(id, bestId, n));
        sfx(playRattle);
        animate(x, 0, spring);
        animate(y, 0, spring);
        if (phase === "idle") setPhase("holding");
        window.setTimeout(() => setRattling(null), 420);
        return;
      }
      setChosen(id);
      setPhase("flying");
      setLamp(false);
      await flyInto(id);
      setPhase("sorted");
      setSaid(sortedLine(id, outcome.confident));
      sfx(playThunk);
      if (awardStamp("first-delivery")) setEarned("first-delivery");
    },
    [attempts, bestId, flyInto, outcome.confident, phase, sfx, x, y],
  );

  // Once delivered, make sure the way home is on screen, whatever the device.
  useEffect(() => {
    if (phase !== "sorted") return;
    const t = window.setTimeout(() => {
      scrollToIfNeeded(document.getElementById("forwarding-slip"), !reduce);
    }, 450);
    return () => window.clearTimeout(t);
  }, [phase, reduce]);

  const reset = () => {
    const pool = MAILBAG.filter((a) => a !== initialAddress);
    const next = pool[bagIndex % pool.length];
    setBagIndex((i) => i + 1);
    setAddress(next);
    setPhase("idle");
    setChosen(null);
    setAttempts(0);
    setLamp(false);
    setSaid(`Another one from the mailbag, for ${next}. Same job, new drawer.`);
    x.set(0);
    y.set(0);
    scale.set(1);
    if (reduce) {
      opacity.set(1);
    } else {
      opacity.set(0);
      animate(opacity, 1, { duration: 0.3 });
    }
    window.setTimeout(() => letterRef.current?.focus(), 30);
  };

  const toggleLamp = () => {
    const next = !lamp;
    setLamp(next);
    setSaid(lampLine(next));
    if (next) {
      sfx(playRustle);
      if (awardStamp("lamp-reader")) setEarned("lamp-reader");
    }
  };

  const drawerAt = (clientX: number, clientY: number): SectionId | null => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const d = (el as HTMLElement).closest?.<HTMLElement>("[data-drawer]");
      if (d?.dataset.drawer) return d.dataset.drawer as SectionId;
    }
    return null;
  };

  // An address Marlo can't read: the letter is smudged and drawers say who they're for.
  const unreadable = !outcome.confident;
  const routeText = describeRoute(routeToPage(bestId));

  const mood: MarloMood =
    phase === "sorted"
      ? "happy"
      : rattling
        ? "worried"
        : phase === "holding" || dragging || lamp || (unreadable && phase === "idle")
          ? "thinking"
          : "idle";

  const dest = chosen ? SECTION_BY_ID[chosen] : null;
  const note = tenantNote(outcome, visits);
  const earnedInfo = earned ? STAMPS.find((s) => s.id === earned) : null;
  const sorted = phase === "sorted";

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <section aria-labelledby="counter-title" className="relative">
          {/*
            One grid, so the headline, Marlo, the letter and the wall all share
            the first screen on a laptop: headline | Marlo, then letter | wall.
            On a phone it stacks in reading order.
          */}
          <div className="grid items-start gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-y-6">
            {/*
              On a phone the order is: explanation, Marlo, then the links, so the
              character and her first line are on the first screen. On a laptop the
              explanation and links stack in the left column.
            */}
            <div className="contents lg:col-start-1 lg:row-start-1 lg:block">
              <div className="order-1 lg:order-none">{hero.top}</div>
              <div className="order-3 lg:order-none lg:mt-6">{hero.actions}</div>
            </div>

            {/* ---------------- The burrow map, Marlo and her speech bubble ---------------- */}
            <div className="relative order-2 lg:order-none lg:col-start-2 lg:row-start-1 lg:self-end">
              <figure className="mb-3 ml-auto hidden max-w-[24rem] lg:block">
                <div className="overflow-hidden rounded-xl border-2 border-soil-deep/60 shadow-[0_10px_20px_-12px_rgb(59_39_28/0.6)]">
                  <BurrowMap to={bestId} />
                </div>
                <figcaption className="font-hand mt-1 text-lg leading-tight text-pencil">
                  {unreadable ? "Unreadable, so the route goes via the front counter." : `Marlo's route: ${routeText}.`}
                </figcaption>
              </figure>
              <div className="mt-12 flex items-end gap-2 sm:gap-4 lg:mt-12">
                <div className="relative w-32 shrink-0 sm:w-44 lg:w-36">
                  <Lamp on={lamp} />
                  <m.div
                    initial={{ y: 60, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.35 }}
                  >
                    <Marlo mood={mood} title="Marlo, a star-nosed mole in an airmail cap" />
                  </m.div>
                </div>
                <div className="paper relative mb-8 min-h-[5.5rem] flex-1 rounded-2xl rounded-bl-sm px-4 py-3 sm:px-5">
                  <span
                    aria-hidden="true"
                    className="absolute -left-2 bottom-3 h-4 w-4 rotate-45 border-b-[1.5px] border-l-[1.5px] border-soil/25 bg-cream"
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    <m.p
                      key={said}
                      ref={announceRef}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="font-hand text-xl leading-snug text-graphite sm:text-[1.4rem]"
                    >
                      {said}
                    </m.p>
                  </AnimatePresence>
                  {/* Screen readers hear every line Marlo says, and the lamp note itself. */}
                  <p className="sr-only" role="status" aria-live="polite">
                    {said}
                    {lamp ? ` Note from the page that moved out: ${note.lines.join(" ")} ${note.signoff}.` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* ---------------- The counter with the lost letter ---------------- */}
            <div className="relative order-4 lg:order-none lg:col-start-1 lg:row-start-2">
              <h2 id="counter-title" className="sr-only">
                Help Marlo with one delivery
              </h2>
              <div className="relative rounded-2xl border-2 border-soil-deep/70 bg-[#f5d987] px-4 pb-6 pt-8 shadow-[inset_0_-10px_0_rgb(90_62_46/0.18)] sm:px-8">
                <AnimatePresence>
                  {sorted && dest && (
                    <m.div
                      key="receipt"
                      initial={{ opacity: 0, y: 24, rotate: -4 }}
                      animate={{ opacity: 1, y: 0, rotate: -2 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: "spring", stiffness: 220, damping: 18 }}
                      className="absolute inset-x-6 top-8 z-20 sm:inset-x-12"
                    >
                      <div className="paper ruled rounded-md px-5 py-4 text-center">
                        <p className="font-hand text-lg text-pencil">Counter receipt, case {caseNo}</p>
                        <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-soil-deep">
                          One letter delivered
                        </p>
                        <p className="font-hand mt-1 text-xl text-leaf">to {dest.label}, with thanks</p>
                        <div className="mx-auto mt-2 w-40">
                          <Postmark middle={today || "TONIGHT"} bottom="PAID IN FULL" colour="#256b3e" waves={false} />
                        </div>
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
                <div className="anim-drop delay-2 [--settle:0deg]">
                  <m.div
                    ref={letterRef}
                    role="button"
                    tabIndex={sorted || phase === "flying" ? -1 : 0}
                    aria-disabled={sorted || phase === "flying"}
                    aria-pressed={phase === "holding"}
                    aria-describedby={lamp ? "tenant-note" : undefined}
                    aria-label={
                      phase === "holding"
                        ? `Lost letter for ${outcome.address}, picked up. Choose a drawer, or press Enter to put it down.`
                        : `Lost letter for ${outcome.address}. Press Enter to pick it up.`
                    }
                    drag={!sorted && phase !== "flying"}
                    dragMomentum={false}
                    dragElastic={0.12}
                    style={{ x, y, scale, opacity, rotate, touchAction: "none" }}
                    whileHover={sorted ? undefined : { scale: 1.02, rotate: -1 }}
                    whileDrag={{ scale: 1.06, cursor: "grabbing", zIndex: 50, boxShadow: "0 30px 40px -18px rgb(59 39 28 / 0.55)" }}
                    onDragStart={() => {
                      setDragging(true);
                      if (phase === "idle") pickUp();
                    }}
                    onDrag={(_, info) => {
                      const id = drawerAt(info.point.x - window.scrollX, info.point.y - window.scrollY);
                      setHovered((prev) => (prev === id ? prev : id));
                    }}
                    onDragEnd={(_, info) => {
                      setDragging(false);
                      justDragged.current = true;
                      window.setTimeout(() => {
                        justDragged.current = false;
                      }, 80);
                      setHovered(null);
                      const id = drawerAt(info.point.x - window.scrollX, info.point.y - window.scrollY);
                      if (id) {
                        void deliver(id);
                      } else {
                        animate(x, 0, spring);
                        animate(y, 0, spring);
                      }
                    }}
                    onClick={() => {
                      if (justDragged.current) return;
                      if (phase === "idle") pickUp();
                      else if (phase === "holding") putDown();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (phase === "idle") pickUp();
                        else if (phase === "holding") putDown();
                      } else if (e.key === "Escape" && phase === "holding") {
                        putDown();
                      }
                    }}
                    className={`relative z-10 mx-auto max-w-[26rem] cursor-grab select-none rounded-md ${
                      phase === "holding" ? "ring-4 ring-ink/70 ring-offset-4 ring-offset-[#f5d987]" : ""
                    }`}
                  >
                    <Envelope
                      address={outcome.address}
                      fromBag={fromBag}
                      sniffed={outcome.confident ? outcome.best.reason?.word : undefined}
                      smudged={unreadable}
                      caseNo={caseNo}
                      flapOpen={phase === "holding" || lamp}
                      lamp={lamp}
                      noteLines={note.lines}
                      signoff={note.signoff}
                    />
                  </m.div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {!sorted && (
                    <button
                      type="button"
                      className="btn btn-paper btn-small"
                      aria-pressed={lamp}
                      aria-controls={lamp ? "tenant-note" : undefined}
                      data-lamp-toggle
                      onClick={toggleLamp}
                    >
                      <LampIcon />
                      {lamp ? "Lower the letter" : "Hold it to the lamp"}
                    </button>
                  )}
                  {phase === "holding" && (
                    <button type="button" className="btn btn-paper btn-small" onClick={putDown}>
                      Put it back down
                    </button>
                  )}
                  {sorted && (
                    <button type="button" className="btn btn-paper btn-small" onClick={reset}>
                      Sort another letter
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ---------------- Pigeonhole wall ---------------- */}
            <div ref={wallRef} className="wood relative order-5 rounded-[1.75rem] p-3 shadow-[0_24px_40px_-20px_rgb(59_39_28/0.7)] sm:p-5 lg:order-none lg:col-start-2 lg:row-start-2">
              <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-3 text-cream">
                <p className="font-hand text-xl sm:text-2xl">
                  {unreadable ? "Smudged! Which fits you?" : phase === "holding" ? "Which drawer, then?" : "Drag it into a drawer"}
                </p>
                <button type="button" className="btn btn-paper btn-small" aria-pressed={sound} onClick={toggleSound}>
                  <SpeakerIcon on={sound} />
                  Sound {sound ? "on" : "off"}
                </button>
              </div>
              <h3 className="sr-only">Pigeonholes</h3>
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-2 xl:grid-cols-3" role="list">
                {SECTIONS.map((s, i) => {
                  const isGuess = outcome.confident && s.id === bestId;
                  const isChosen = sorted && chosen === s.id;
                  const active = hovered === s.id;
                  return (
                    <li key={s.id}>
                      <m.button
                        ref={(el: HTMLButtonElement | null) => {
                          drawerRefs.current[s.id] = el;
                        }}
                        type="button"
                        data-drawer={s.id}
                        disabled={sorted || phase === "flying"}
                        onClick={() => void deliver(s.id)}
                        aria-label={`Post the letter into ${s.label}${isGuess ? " (Marlo's pencilled guess)" : ""}`}
                        initial={{ opacity: 0, y: 14 }}
                        animate={
                          rattling === s.id
                            ? { opacity: 1, x: [0, -6, 6, -4, 4, 0], y: 0 }
                            : { opacity: 1, x: 0, y: active ? -4 : 0 }
                        }
                        transition={rattling === s.id ? { duration: 0.38 } : { delay: 0.5 + i * 0.06, ...spring }}
                        whileHover={sorted ? undefined : { y: -4 }}
                        whileTap={sorted ? undefined : { scale: 0.97 }}
                        className={`group relative flex min-h-[7.5rem] w-full flex-col justify-between overflow-visible rounded-xl p-2.5 text-left transition-colors sm:min-h-[8.5rem] ${
                          active || isChosen ? "bg-[#2a1b13]" : "bg-[#3b271c]"
                        } shadow-[inset_0_10px_18px_rgb(0_0_0/0.45)] disabled:cursor-default`}
                      >
                        {/* letters already in the drawer */}
                        <span aria-hidden="true" className="relative block h-10">
                          <span className="absolute bottom-0 left-2 h-8 w-[55%] -rotate-6 rounded-sm bg-cream/85 transition-transform duration-300 group-hover:-translate-y-1.5" />
                          <span className="absolute bottom-0 left-6 h-7 w-[45%] rotate-3 rounded-sm bg-pink-soft/90 transition-transform duration-300 group-hover:-translate-y-2.5" />
                        </span>
                        {/* label card */}
                        <span className="relative block rounded-md bg-cream px-2.5 py-2 shadow-[0_2px_0_rgb(0_0_0/0.25)]">
                          <span className="block font-bold leading-tight text-graphite">{s.label}</span>
                          {unreadable ? (
                            <span className="block text-[0.8rem] leading-tight text-pencil first-letter:uppercase">{s.intent}</span>
                          ) : (
                            <span className="block text-[0.8rem] leading-tight text-pencil xl:hidden">{s.keeper}</span>
                          )}
                          {isGuess && (
                            <PencilCircle className="pointer-events-none absolute -left-4 -top-3.5 h-[calc(100%+1.75rem)] w-[calc(100%+2rem)]" />
                          )}
                        </span>
                        {isChosen && (
                          <span className="absolute -right-2 -top-3">
                            <Stamp width={50} motif="envelope" value="OK" colour="#256b3e" tilt={8} className="anim-thunk" />
                          </span>
                        )}
                      </m.button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 px-1 text-[0.95rem] text-cream">
                <span className="font-hand text-lg text-pink">Marlo&rsquo;s note: </span>
                {explainGuess(outcome)} Every drawer is a real page, so posting the letter is also your way home.
              </p>
            </div>
          </div>

          {/* ---------------- Forwarding slip ---------------- */}
          <AnimatePresence>
            {sorted && dest && (
              <m.div
                key="slip"
                id="forwarding-slip"
                initial={{ opacity: 0, rotateX: -70, y: -20 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ type: "spring", stiffness: 180, damping: 20 }}
                style={{ transformOrigin: "top center", transformPerspective: 900 }}
                className="paper relative mt-10 overflow-hidden rounded-2xl"
                role="region"
                aria-label="Forwarding slip"
              >
                <div className="airmail-edge h-2" aria-hidden="true" />
                <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-10">
                  <div>
                    <p className="font-hand text-xl text-ink">Forwarding slip, case {caseNo}</p>
                    <h3 className="mt-1 text-3xl text-soil-deep sm:text-4xl">Delivered to {dest.label}</h3>
                    <p className="mt-3 max-w-xl">
                      {dest.blurb} The letter for <span className="font-hand text-lg">{outcome.address}</span> is
                      waiting for you there.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link href={dest.href} className="btn btn-ink">
                        Follow the letter to {dest.label}
                      </Link>
                      <a
                        href={`/api/postcard?path=${encodeURIComponent(outcome.address)}&to=${dest.id}`}
                        target="_blank"
                        rel="noopener"
                        className="btn btn-paper"
                      >
                        Get a postcard of this
                        <span className="sr-only"> (opens an image in a new tab)</span>
                      </a>
                    </div>
                  </div>
                  {/* Directions home: the letter walks the tunnels to its drawer. */}
                  <figure>
                    <div className="overflow-hidden rounded-xl border-2 border-soil-deep/60 shadow-[0_10px_20px_-12px_rgb(59_39_28/0.6)]">
                      <BurrowMap to={dest.id} travel interactive />
                    </div>
                    <figcaption className="font-hand mt-2 text-lg leading-tight text-pencil">
                      Directions home: {describeRoute(routeToPage(dest.id))}.
                    </figcaption>
                  </figure>
                </div>
              </m.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {earnedInfo && (
              <m.div
                key={earnedInfo.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="paper mt-8 flex flex-wrap items-center gap-5 rounded-2xl p-5"
                role="status"
              >
                <Stamp width={64} colour={earnedInfo.colour} motif={earnedInfo.motif} value={earnedInfo.value} tilt={-6} className="anim-thunk" />
                <div className="min-w-0 flex-1">
                  <p className="font-hand text-2xl text-ink">A stamp for your album: {earnedInfo.name}</p>
                  <p className="text-pencil">{earnedInfo.how} It&rsquo;s been pressed into your Stamp Album.</p>
                </div>
                <Link href="/stamps" className="btn btn-paper btn-small">
                  Open the Stamp Album
                </Link>
              </m.div>
            )}
          </AnimatePresence>
        </section>
      </MotionConfig>
    </LazyMotion>
  );
}

/* ------------------------------------------------------------------ */

/** The word Marlo recognised gets a pencilled wavy underline. */
function Sniffed({ address, word }: { address: string; word?: string }) {
  const i = word ? address.toLowerCase().indexOf(word.toLowerCase()) : -1;
  if (!word || i < 0) return <>{address}</>;
  return (
    <>
      {address.slice(0, i)}
      <mark className="bg-transparent text-ink underline decoration-ink decoration-wavy decoration-2 underline-offset-[6px]">
        {address.slice(i, i + word.length)}
      </mark>
      {address.slice(i + word.length)}
    </>
  );
}

function Envelope({
  address,
  fromBag,
  sniffed,
  smudged,
  caseNo,
  flapOpen,
  lamp,
  noteLines,
  signoff,
}: {
  address: string;
  fromBag: boolean;
  sniffed?: string;
  /** Marlo can't read this address: show it rubbed out and coffee-ringed. */
  smudged: boolean;
  caseNo: string;
  flapOpen: boolean;
  lamp: boolean;
  noteLines: string[];
  signoff: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-md border-[1.5px] border-soil/40 transition-[background-color,box-shadow] duration-500 ${
        lamp ? "bg-[#fffbe6] shadow-[0_0_60px_10px_rgb(255_221_120/0.85)]" : "bg-cream shadow-[0_14px_24px_-14px_rgb(59_39_28/0.6)]"
      }`}
    >
      {/* flap */}
      <svg
        viewBox="0 0 400 90"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[4.5rem] w-full origin-top transition-transform duration-500"
        style={{ transform: flapOpen ? "perspective(600px) rotateX(58deg)" : "none" }}
      >
        <path d="M0 0 L200 86 L400 0 Z" fill="#f6e7b3" stroke="rgb(90 62 46 / 0.35)" strokeWidth="1.5" />
      </svg>
      <div className="airmail-edge absolute inset-x-0 bottom-0 h-1.5" aria-hidden="true" />

      <div className="relative px-5 pb-7 pt-5 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <p className="font-hand relative z-10 text-base leading-tight text-pencil">
            {fromBag ? "From Marlo's mailbag" : "Return to sender"}
            <br />
            <span className="text-ink">{fromBag ? "also moved house" : "no forwarding address"}</span>
          </p>
          <span className="relative z-10 -mr-1 -mt-1 shrink-0">
            <Stamp width={58} motif="door" value="404" colour="#c21e46" tilt={6} />
            <Postmark
              middle={caseNo}
              bottom="RETURNED"
              waves={false}
              colour="#2f4d8f"
              className="pointer-events-none absolute -left-8 top-5 w-28 -rotate-12 opacity-80"
            />
          </span>
        </div>

        <div className="relative mt-6 sm:mt-8">
          <p className="text-sm text-pencil">To the page at</p>
          <p
            className={`anim-write delay-4 font-hand break-words text-[1.7rem] leading-[1.15] text-graphite sm:text-[2rem] ${
              smudged ? "smudge" : ""
            }`}
          >
            <Sniffed address={address} word={sniffed} />
          </p>
          {smudged && (
            <>
              <svg
                viewBox="0 0 300 90"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-2 top-3 h-[calc(100%-0.5rem)] w-[calc(100%+1rem)]"
              >
                <ellipse cx="90" cy="46" rx="70" ry="30" fill="rgb(90 62 46 / 0.14)" />
                <ellipse cx="210" cy="40" rx="55" ry="24" fill="rgb(194 30 70 / 0.09)" />
                <circle cx="205" cy="46" r="36" fill="none" stroke="rgb(90 62 46 / 0.3)" strokeWidth="3.5" strokeDasharray="150 40" />
              </svg>
              <p className="font-hand relative text-lg text-ink">Smudged beyond reading</p>
            </>
          )}
          <svg viewBox="0 0 300 10" preserveAspectRatio="none" className="mt-1 h-2 w-full" aria-hidden="true">
            <path d="M2 6 C 60 2, 120 9, 180 5 S 270 3, 298 6" fill="none" stroke="#6d6461" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <p className="font-hand mt-1 text-lg text-pencil">c/o the Underburrow dead letter desk</p>
        </div>
      </div>

      {/* The note from the former tenant, visible only against the lamp. */}
      <AnimatePresence>
        {lamp && (
          <m.div
            id="tenant-note"
            key="note"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 z-20 flex flex-col justify-center bg-[#fff4c9] px-5 py-4 sm:px-7"
          >
            <p className="sr-only">Note from the page that moved out:</p>
            {noteLines.map((line, i) => (
              <m.p
                key={line}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.18 }}
                className="font-hand text-[1.15rem] leading-snug text-soil-deep sm:text-xl"
              >
                {line}
              </m.p>
            ))}
            <p className="font-hand mt-2 text-right text-lg text-ink">{signoff}</p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Lamp({ on }: { on: boolean }) {
  return (
    <div className="pointer-events-none absolute -top-16 left-1/2 w-16 -translate-x-1/2" aria-hidden="true">
      <svg viewBox="0 0 64 80" className="anim-sway w-full overflow-visible">
        <path d="M32 0 V26" stroke="#3b271c" strokeWidth="2" />
        <path d="M14 44 Q32 18 50 44 Z" fill="#256b3e" stroke="#163f25" strokeWidth="2" />
        <circle cx="32" cy="48" r="7" fill={on ? "#ffe9a0" : "#d9c487"} />
        <defs>
          <radialGradient id="lamp-glow" cx="50%" cy="30%" r="60%">
            <stop offset="0%" stopColor="#fff2b8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffe28a" stopOpacity="0" />
          </radialGradient>
        </defs>
        {on && <ellipse className="anim-glow" cx="32" cy="78" rx="58" ry="44" fill="url(#lamp-glow)" />}
      </svg>
    </div>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
    </svg>
  );
}

function LampIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M5 14l7-8 7 8z" />
      <path d="M10 18h4M12 14v4" />
    </svg>
  );
}
