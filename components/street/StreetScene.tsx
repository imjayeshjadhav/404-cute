"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { SECTION_BY_ID } from "@/lib/sections";
import { formatPin } from "@/lib/sorter";
import { withGhosts, type PlanHouse, type StreetPlan } from "@/lib/street/plan";
import { arriveAtLine, arrivalLine, deliveredLine, kindLine, nudgeLine, peekHint, whyLine } from "@/lib/guide";
import { GREENHOUSE, NAME, SECRET_NOTE, intro } from "@/lib/story";
import { knownIds, ghostsFor, type TownEntry } from "@/lib/town-model";
import { recordDelivery, recordKnock, recordLost } from "@/lib/town";
import { recordVisit, setSoundPref } from "@/lib/keepsakes";
import { completeTask, openGuide } from "@/lib/journey";
import { isStoryLetter } from "@/lib/journey-model";
import { useHour, useReducedMotion, useSound, useTown, useVisits } from "@/lib/hooks";
import { leadGuide } from "@/lib/shift";
import { StaffFace } from "@/components/story/StaffFace";
import { playBell, playKnock, playRattle, playRustle, playThunk } from "@/lib/sound";
import { Guide, type GuideMood } from "@/components/art/Guide";
import { HouseArt } from "./HouseSvg";
import { Doorstep } from "./Doorstep";

/** How long the walker takes between doors (CSS transition, so it runs off the main thread). */
const WALK_MS = 520;

function scrollIntoViewIfNeeded(el: HTMLElement | null, smooth: boolean) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.top >= 0 && r.bottom <= window.innerHeight) return;
  el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
}

function slotLabel(h: PlanHouse, known: boolean): string {
  if (h.type === "lot" && h.lot?.greenhouse) return `Number ${h.plate}, the Old Greenhouse, lit up. It takes the letter.`;
  if (h.type === "lot" && h.lot?.letterDoor) return `Number ${h.plate}, your letter's door, ${h.lot.prefix}. An empty plot with a door still standing.`;
  if (h.type === "lot") return `Number ${h.plate}, ${h.lot?.collapsed ? `${h.lot.collapsed} more empty plots` : `an empty plot at ${h.lot?.prefix}`}.`;
  if (h.type === "ghost") return `Number ${h.plate}, a ghost house for the address ${h.label}, which you lost earlier.`;
  const s = h.sectionId ? SECTION_BY_ID[h.sectionId] : null;
  return `Number ${h.plate}, ${s?.label ?? h.label}.${known ? " You have knocked here before." : ""}`;
}

interface SlotProps {
  house: PlanHouse;
  plan: StreetPlan;
  selected: boolean;
  open: boolean;
  delivered: boolean;
  known: boolean;
  hint: boolean;
  night: boolean;
  setSlot: (id: string, el: HTMLLIElement | null) => void;
  setButton: (id: string, el: HTMLButtonElement | null) => void;
  onActivate: (id: string) => void;
}

/**
 * One house on the gali. Memoised: a knock or a step only re-renders the one or
 * two houses whose state changed, not every drawing on the street.
 */
const Slot = memo(function Slot({ house: h, plan, selected, open, delivered, known, hint, night, setSlot, setButton, onActivate }: SlotProps) {
  const letterDoor = h.type === "lot" && h.lot?.letterDoor;
  return (
    <li
      ref={(el) => setSlot(h.id, el)}
      className="slot"
      data-house={h.id}
      data-type={h.type}
      data-kind={h.lot?.kind}
      data-selected={selected}
      data-open={open}
      data-delivered={delivered}
      data-known={known}
      data-hint={hint}
      data-greenhouse={h.lot?.greenhouse || undefined}
    >
      <button
        type="button"
        ref={(el) => setButton(h.id, el)}
        tabIndex={selected ? 0 : -1}
        aria-current={selected ? "true" : undefined}
        aria-label={slotLabel(h, known)}
        onClick={() => onActivate(h.id)}
        className={`slot-btn ${open ? "is-open" : ""} ${known || night ? "is-lit" : ""}`}
      >
        <span className="slot-art">
          <HouseArt house={h} />
          {night && <span className="lamp" aria-hidden="true" />}
          {delivered && (
            <span className="slot-stamp" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7" />
              </svg>
            </span>
          )}
          {h.lot?.ext && <span className="slot-ext" aria-hidden="true">.{h.lot.ext}</span>}
        </span>
        <span className="slot-plate" aria-hidden="true">{h.plate}</span>
        <span className="slot-name" aria-hidden="true">
          {h.lot?.greenhouse ? "Old Greenhouse" : h.type === "lot" ? (h.lot?.collapsed ? h.label : h.lot?.prefix) : h.type === "ghost" ? h.label : (SECTION_BY_ID[h.sectionId!]?.label ?? h.label)}
        </span>
        {letterDoor && (
          <span className="slot-pin" aria-hidden="true">
            PIN {formatPin(plan.pin)}
          </span>
        )}
      </button>
    </li>
  );
});

/**
 * The gali: the visitor's lost address laid out as a lane of houses. They
 * walk it (arrow keys, swipe, or the buttons), knock on doors to learn what
 * each real page is, peek through letterboxes, and hand the letter to the
 * house that takes it. There is no dragging and no sorting into boxes.
 *
 * It never traps the visitor: Escape steps back, the way home is in the page
 * above and in the directory below, and the whole experience works with the
 * keyboard alone.
 */
export function StreetScene({ plan }: { plan: StreetPlan }) {
  const reduce = useReducedMotion();
  const visits = useVisits();
  const town = useTown();
  const sound = useSound();
  // One voice on a 404: whoever is on shift walks the gali, and the corner guide is the same person.
  const hour = useHour();
  const speaker = leadGuide("gali", hour < 0 ? 20 : hour);

  // Remember this address (browser only; the experience never depends on it).
  useEffect(() => {
    recordVisit();
    recordLost(plan.address);
  }, [plan.address]);

  // Knocking writes to the mohalla, which hands back a new array. The ghost houses
  // only depend on the other addresses, so key them on those: a knock must not
  // rebuild every house drawing on the street.
  const ghostKey = useMemo(
    () => JSON.stringify(ghostsFor(town, plan.address, 6).map((e) => [e.a, e.t, e.to ?? null])),
    [town, plan.address],
  );
  const ghosts = useMemo<TownEntry[]>(
    () => (JSON.parse(ghostKey) as [string, number, TownEntry["to"] | null][]).map(([a, t, to]) => (to ? { a, t, to } : { a, t })),
    [ghostKey],
  );
  const known = useMemo(() => knownIds(town), [town]);
  const houses = useMemo(() => withGhosts(plan, ghosts), [plan, ghosts]);
  const night = visits >= 3 || town.length >= 3;

  // On the greenhouse's lane, start at the corner and walk to the lit house; elsewhere, at the letter's door.
  const [selectedId, setSelectedId] = useState(plan.greenhouse ? plan.houses[0].id : plan.houses[plan.lostIndex].id);
  const [knockedId, setKnockedId] = useState<string | null>(null);
  const [peekId, setPeekId] = useState<string | null>(null);
  const [delivered, setDelivered] = useState<string | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [fly, setFly] = useState<{ key: number; x: number } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<string, HTMLLIElement>());
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const placed = useRef(false);
  const walkerX = useRef(0);
  const walkTimer = useRef<number | undefined>(undefined);

  const setSlot = useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) slots.current.set(id, el);
    else slots.current.delete(id);
  }, []);
  const setButton = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(id, el);
    else buttons.current.delete(id);
  }, []);

  const index = Math.max(0, houses.findIndex((h) => h.id === selectedId));
  const selected = houses[index];
  const letterId = plan.houses[plan.lostIndex].id;

  const sfx = useCallback(
    (fn: () => void) => {
      if (sound) fn();
    },
    [sound],
  );

  /** Moves the walker and the view to the selected door. */
  const reposition = useCallback(
    (animated: boolean) => {
      const slot = slots.current.get(selectedId);
      const scroller = scrollRef.current;
      if (!slot || !scroller) return;
      // Door centre in the track's coordinates (the row of houses sits inside the track's padding).
      const row = slot.offsetParent instanceof HTMLElement ? slot.offsetParent.offsetLeft : 0;
      const target = row + slot.offsetLeft + slot.offsetWidth / 2;
      const walker = walkerRef.current;
      const smooth = animated && !reduce && placed.current && target !== walkerX.current;
      walkerX.current = target;
      if (walker) {
        // A compositor-only transform transition: no JavaScript runs while he walks.
        walker.style.transition = smooth ? `transform ${WALK_MS}ms var(--ease-out-soft), opacity 300ms ease` : "opacity 300ms ease";
        walker.style.transform = `translateX(${target}px)`;
        walker.style.opacity = "1";
        window.clearTimeout(walkTimer.current);
        if (smooth) {
          walker.classList.add("walking");
          walkTimer.current = window.setTimeout(() => walker.classList.remove("walking"), WALK_MS);
        } else {
          walker.classList.remove("walking");
        }
      }
      const left = Math.min(Math.max(0, target - scroller.clientWidth / 2), Math.max(0, scroller.scrollWidth - scroller.clientWidth));
      scroller.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
      // Point the doorstep card's notch at this door, where it will sit once the street has scrolled.
      panelRef.current?.style.setProperty("--door-x", `${Math.round(target - left + 2)}px`);
      placed.current = true;
    },
    [selectedId, reduce],
  );

  useEffect(() => () => window.clearTimeout(walkTimer.current), []);

  useLayoutEffect(() => {
    reposition(true);
  }, [reposition, houses.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => reposition(false));
    ro.observe(track);
    return () => ro.disconnect();
  }, [reposition]);

  const focusButton = (id: string) => {
    window.requestAnimationFrame(() => buttons.current.get(id)?.focus({ preventScroll: true }));
  };

  // The secret for the curious: three knocks on your letter's own empty door.
  const letterKnocks = useRef(0);
  const knock = useCallback(
    (house: PlanHouse) => {
      setKnockedId(house.id);
      setNudge(null);
      sfx(playKnock);
      if (house.sectionId) recordKnock(plan.address, house.sectionId);
      if (house.type === "lot" && house.lot?.letterDoor && !house.lot.greenhouse) {
        letterKnocks.current += 1;
        if (letterKnocks.current === 3) {
          setSaid(SECRET_NOTE);
          completeTask("secret");
        }
      }
    },
    [plan.address, sfx],
  );

  const go = useCallback(
    (id: string, opts: { knock?: boolean; focus?: boolean } = {}) => {
      const house = houses.find((h) => h.id === id);
      if (!house) return;
      setSelectedId(id);
      setPeekId(null);
      setNudge(null);
      setSaid(arriveAtLine(house, plan));
      if (opts.knock) knock(house);
      else setKnockedId(null);
      if (opts.focus) focusButton(id);
    },
    [houses, plan, knock],
  );

  // Houses get one stable click handler, so clicking a door doesn't re-render the others.
  const goRef = useRef(go);
  useLayoutEffect(() => {
    goRef.current = go;
  }, [go]);
  const activate = useCallback((id: string) => goRef.current(id, { knock: true }), []);

  const walk = (delta: number) => {
    const next = Math.min(houses.length - 1, Math.max(0, index + delta));
    if (next !== index) go(houses[next].id, { focus: true });
  };

  const togglePeek = () => {
    if (selected.type === "ghost") {
      setSaid("Ghost houses have no letterbox: this one is only a pencil outline.");
      return;
    }
    if (selected.type === "lot" && !selected.lot?.letterDoor) {
      setSaid("Nothing to peek at: this plot is empty.");
      return;
    }
    sfx(playRustle);
    setPeekId((p) => (p === selected.id ? null : selected.id));
    if (selected.sectionId) recordKnock(plan.address, selected.sectionId);
  };

  const stepBack = () => {
    setKnockedId(null);
    setPeekId(null);
    setNudge(null);
  };

  const handOver = () => {
    if (delivered) return;
    // The finale: on the Old Greenhouse's new lane, only the greenhouse takes the letter.
    if (plan.greenhouse) {
      if (!selected.lot?.greenhouse) {
        setNudge(GREENHOUSE.nudge);
        sfx(playRattle);
        return;
      }
      setNudge(null);
      setDelivered(selected.id);
      setKnockedId(selected.id);
      if (!reduce) setFly((f) => ({ key: (f?.key ?? 0) + 1, x: walkerX.current }));
      setSaid("Delivered home. Listen: the whole lane smells of jasmine.");
      completeTask("finished");
      window.setTimeout(() => sfx(playThunk), reduce ? 0 : 450);
      return;
    }
    if ((selected.type !== "real" && selected.type !== "counter") || !selected.sectionId) return;
    const dest = plan.destination;
    if (dest.confident && selected.sectionId !== dest.sectionId) {
      setNudge(nudgeLine(selected, plan, houses));
      sfx(playRattle);
      return;
    }
    setNudge(null);
    setDelivered(selected.id);
    setKnockedId(selected.id);
    if (!reduce) setFly((f) => ({ key: (f?.key ?? 0) + 1, x: walkerX.current }));
    setSaid(deliveredLine(selected, plan));
    recordDelivery(plan.address, selected.sectionId);
    // Only the Old Greenhouse's letter is part of the story (it comes back: it moved).
    if (isStoryLetter(plan.address)) completeTask("delivered", { deliveredTo: selected.sectionId });
    window.setTimeout(() => sfx(playThunk), reduce ? 0 : 450);
  };

  // Once the letter is delivered, make sure the way home is on screen.
  useEffect(() => {
    if (!delivered) return;
    const t = window.setTimeout(() => scrollIntoViewIfNeeded(panelRef.current, !reduce), reduce ? 0 : 500);
    return () => window.clearTimeout(t);
  }, [delivered, reduce]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        walk(1);
        break;
      case "ArrowLeft":
        e.preventDefault();
        walk(-1);
        break;
      case "Home":
        e.preventDefault();
        go(houses[0].id, { focus: true });
        break;
      case "End":
        e.preventDefault();
        go(houses[houses.length - 1].id, { focus: true });
        break;
      case "p":
      case "P":
        e.preventDefault();
        togglePeek();
        break;
      case "Escape":
        stepBack();
        break;
      default:
    }
  };

  const toggleSound = () => {
    const next = !sound;
    setSoundPref(next);
    if (next) playBell();
  };

  const line = said ?? arrivalLine(visits, plan, ghosts.length, intro(speaker));
  const mood: GuideMood = delivered ? "happy" : nudge ? "worried" : knockedId || peekId ? "thinking" : "idle";
  const hint = visits >= 2;
  const dest = plan.destination;
  const destSection = SECTION_BY_ID[dest.sectionId];
  const real = selected.type === "real" || selected.type === "counter";
  const greenhouseDoor = Boolean(selected.lot?.greenhouse);
  const selectedSection = selected.sectionId ? SECTION_BY_ID[selected.sectionId] : null;
  const isKnocked = knockedId === selected.id;
  const isPeeked = peekId === selected.id;
  const canPeek = selected.type !== "ghost" && (selected.type !== "lot" || Boolean(selected.lot?.letterDoor));

  return (
        <section aria-labelledby="gali-title" data-gali className="relative">
          <h2 id="gali-title" className="sr-only">
            The gali: walk down your address
          </h2>

          <div className="flex items-end gap-2 sm:gap-4">
            <div className="w-14 shrink-0 sm:w-28">
              {speaker === "jayesh" ? <Guide mood={mood} title="Jayesh, a star-nosed mole in an airmail cap" /> : <StaffFace id={speaker} title={`${NAME[speaker]}, on shift now`} />}
            </div>
            <div className="paper relative mb-3 min-h-14 flex-1 rounded-2xl rounded-bl-sm px-3 py-2 sm:min-h-16 sm:px-4 sm:py-3">
              <span aria-hidden="true" className="absolute -left-2 bottom-3 h-4 w-4 rotate-45 border-b-[1.5px] border-l-[1.5px] border-soil/25 bg-cream" />
              <p key={delivered ? "delivered" : line} className="bubble-line font-hand text-lg leading-snug text-graphite sm:text-[1.35rem]">
                {delivered ? (plan.greenhouse ? line : "Go well, and mind the step on your way out.") : line}
              </p>
              {/* Screen readers hear every line, and every nudge. */}
              <p className="sr-only" role="status" aria-live="polite">
                {nudge ?? said ?? arrivalLine(visits, plan, ghosts.length, intro(speaker))}
                {hint && !said ? ` ${peekHint(visits)}` : ""}
              </p>
            </div>
          </div>

          <div className={`gali gali-sky-${plan.sky} gali-ground-${plan.ground} ${night ? "gali-night" : ""}`}>
            <span className="gali-sun" aria-hidden="true" />
            <div ref={scrollRef} className="gali-scroll" onKeyDown={onKeyDown}>
              <div ref={trackRef} className="gali-track">
                <ul className="gali-houses" aria-label="The gali. Left and right arrows walk, Enter knocks, P peeks through the letterbox, Escape steps back.">
                  {houses.map((h) => (
                    <Slot
                      key={h.id}
                      house={h}
                      plan={plan}
                      selected={h.id === selectedId}
                      open={h.id === knockedId || h.id === delivered}
                      delivered={h.id === delivered}
                      known={Boolean(h.sectionId && known.has(h.sectionId) && h.type === "real")}
                      hint={hint && (h.type === "real" || h.type === "counter")}
                      night={night}
                      setSlot={setSlot}
                      setButton={setButton}
                      onActivate={activate}
                    />
                  ))}
                </ul>
                <div ref={walkerRef} style={{ opacity: 0 }} className="walker" aria-hidden="true">
                  {speaker === "jayesh" ? <Guide mood={mood} className="walker-art" /> : <StaffFace id={speaker} className="walker-art" />}
                  <span className="walker-letter" />
                </div>
                {fly && (
                  <span key={fly.key} className="fly-letter-at" style={{ transform: `translateX(${fly.x}px)` }} aria-hidden="true">
                    <span className="fly-letter" />
                  </span>
                )}
              </div>
            </div>
            <div className="gali-edge gali-edge-l" aria-hidden="true" />
            <div className="gali-edge gali-edge-r" aria-hidden="true" />
          </div>

          {/*
            What the door you knocked on says appears right here, under the street,
            with a notch pointing at that door: no scrolling away to read it.
          */}
          <div ref={panelRef} className="doorstep-at" aria-live="off" data-doorstep-at>
            <Doorstep
              plan={plan}
              houses={houses}
              house={selected}
              visits={visits}
              knocked={isKnocked}
              peeked={isPeeked}
              delivered={delivered}
              nudge={nudge}
              mohallaCount={town.length}
            />
          </div>

          {/*
            The action dock. Every control sits right under the street, and it stays
            pinned to the bottom of the screen while you are in the gali, so nobody
            has to scroll away from the doors to knock, peek or hand over the letter.
          */}
          <div className="dock" role="group" aria-label="Walk, knock, peek and hand over the letter" data-dock>
            <div className="dock-row">
              <button type="button" className="btn btn-paper dock-walk" onClick={() => walk(-1)} disabled={index === 0} aria-label="Walk left" aria-keyshortcuts="ArrowLeft">
                <span aria-hidden="true">&larr;</span>
                <span className="hidden sm:inline">Walk left</span>
              </button>

              <div className="dock-main">
                {!delivered && (!isKnocked || (selected.id === letterId && !greenhouseDoor)) && (
                  <button type="button" className="btn btn-ink" onClick={() => knock(selected)}>
                    {isKnocked ? "Knock again" : "Knock"}
                  </button>
                )}
                {!delivered && (real || greenhouseDoor) && isKnocked && (
                  <button type="button" className="btn btn-ink" onClick={handOver} aria-label="Hand the letter over">
                    <span className="sm:hidden">Hand over</span>
                    <span className="hidden sm:inline">Hand the letter over</span>
                  </button>
                )}
                {canPeek && (
                  <button type="button" className="btn btn-paper" aria-pressed={isPeeked} onClick={togglePeek} aria-keyshortcuts="P" aria-label={isPeeked ? "Close the letterbox" : "Peek through the letterbox"}>
                    <span className="sm:hidden">{isPeeked ? "Close" : "Peek"}</span>
                    <span className="hidden sm:inline">{isPeeked ? "Close the letterbox" : "Peek through the letterbox"}</span>
                  </button>
                )}
                {real && isKnocked && selectedSection && (
                  <Link href={selectedSection.href} className="btn btn-paper dock-goto" aria-label={`Go to ${selectedSection.label}`}>
                    <span className="sm:hidden">Go to {selectedSection.short}</span>
                    <span className="hidden sm:inline">Go to {selectedSection.label}</span>
                  </Link>
                )}
                {!delivered && (isKnocked || isPeeked) && (
                  <button type="button" className="btn btn-paper btn-small dock-stepback" onClick={stepBack} aria-keyshortcuts="Escape">
                    Step back
                  </button>
                )}
              </div>

              <button type="button" className="btn btn-paper dock-walk" onClick={() => walk(1)} disabled={index === houses.length - 1} aria-label="Walk right" aria-keyshortcuts="ArrowRight">
                <span className="hidden sm:inline">Walk right</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>

          </div>
          <div className="dock-sub">
            <span className="font-hand text-lg text-pencil" aria-hidden="true">
              Door {index + 1} of {houses.length}
            </span>
            <button type="button" className="link-pencil min-h-11 px-1 text-sm font-bold" onClick={() => go(letterId, { focus: true })}>
              Back to my door
            </button>
            <button type="button" className="link-pencil min-h-11 px-1 text-sm font-bold" aria-pressed={sound} onClick={toggleSound}>
              Sound {sound ? "on" : "off"}
            </button>
            {/* On phones the guide lives here, so nothing floats over the gali. */}
            <button type="button" className="link-pencil min-h-11 px-1 text-sm font-bold sm:hidden" onClick={openGuide} data-dock-guide>
              Ask for help
            </button>
          </div>

          <p className="mt-4 max-w-3xl text-[0.95rem] text-pencil" data-readout>
            <span className="font-hand text-lg text-ink">What Jayesh read in your address: </span>
            {kindLine(plan.primary, plan)}{" "}
            {dest.confident ? `The nearest house is ${destSection.label}. ${whyLine(dest)}` : "No house stands out, so knock on whatever sounds like what you were after."}
          </p>
        </section>
  );
}
