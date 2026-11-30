import { DEMO_LOST_PATH, isSectionId, type SectionId } from "./sections";

/**
 * The visitor's journey: "The letter for the Old Greenhouse". Pure functions
 * only (parse, validate, update, decide what's next, check the address), so
 * the whole game is unit tested without a browser. Storage lives in
 * lib/journey.ts.
 *
 * The story, in one breath: the demo letter is addressed to the Old
 * Greenhouse's old address. It moved, with no forwarding address. Three staff
 * each hold one line of the new one (the lane, the house, the PIN). The
 * visitor writes those on the envelope, which builds a brand-new gali, and
 * delivers the letter to the lit greenhouse at the end of it.
 *
 * Nothing is locked: clues can be found in any order, and a visitor who
 * guesses the address can write it straight away.
 */

/** The places in the story. "gali" is any 404 page. */
export type PageId = "home" | "gali" | "stamps" | "parcels" | "rates" | "staff" | "credits";
export const PAGES: PageId[] = ["home", "gali", "stamps", "parcels", "rates", "staff", "credits"];

const REAL_PAGES: Record<string, PageId> = { "/": "home", "/stamps": "stamps", "/parcels": "parcels", "/rates": "rates", "/staff": "staff", "/credits": "credits" };

/** Which story place a URL path is. Anything that isn't a real page is the gali (a 404). */
export function pageFromPath(pathname: string | null): PageId {
  if (!pathname) return "gali";
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return Object.hasOwn(REAL_PAGES, clean) ? REAL_PAGES[clean] : "gali";
}

export type StaffId = "jayesh" | "tanuja" | "ashwini" | "veena";
export const STAFF_IDS: StaffId[] = ["jayesh", "tanuja", "ashwini", "veena"];
export const isStaffId = (x: unknown): x is StaffId => typeof x === "string" && (STAFF_IDS as string[]).includes(x);

/**
 * Things the visitor does:
 *   delivered  handed the Old Greenhouse's letter over in the first gali (it came back: moved)
 *   lane       solved Tanuja's riddle in the register at Your Mohalla
 *   house      grew the greenhouse tomato and read its label
 *   pin        made Veena's balance read exactly seven tolas
 *   addressed  wrote the new address on the envelope
 *   finished   delivered the letter to the Old Greenhouse in its new gali
 *   secret     knocked three times on an empty door
 */
export type TaskId = "delivered" | "lane" | "house" | "pin" | "addressed" | "finished" | "secret";
const TASKS: TaskId[] = ["delivered", "lane", "house", "pin", "addressed", "finished", "secret"];

/** The route card's stamps, in story order. */
export const STAMP_ORDER: TaskId[] = ["delivered", "lane", "house", "pin", "finished"];

/** The three lines of the Old Greenhouse's new address, and who holds each one. */
export type ClueId = "lane" | "house" | "pin";
export const CLUE_ORDER: ClueId[] = ["lane", "house", "pin"];
export const CLUE_TEXT: Record<ClueId, string> = { lane: "Chameli Gali", house: "No. 12", pin: "PIN 404 007" };
export const CLUE_GIVER: Record<ClueId, StaffId> = { lane: "tanuja", house: "ashwini", pin: "veena" };
export const CLUE_PLACE: Record<ClueId, { page: PageId; href: string; name: string }> = {
  lane: { page: "stamps", href: "/stamps", name: "Your Mohalla" },
  house: { page: "parcels", href: "/parcels", name: "Seeds & Parcels" },
  pin: { page: "rates", href: "/rates", name: "Postal Rates" },
};

/** Where the Old Greenhouse lives now. It is not a page of this site, so it is a 404: its own gali. */
export const GREENHOUSE_PATH = "/chameli-gali/12/404007";
export const NEW_ADDRESS = "Chameli Gali, No. 12, PIN 404 007";

/** The weight (in tolas) Veena's puzzle asks for: the greenhouse always sent parcels of exactly this. */
export const PIN_TOLAS = 7;

export interface Journey {
  v: 2;
  /** When each task was done, ms since the epoch. */
  done: Partial<Record<TaskId, number>>;
  /** Which house the first letter was handed to (it came back, but the slip says where). */
  deliveredTo?: SectionId;
  /** "Just looking around": story prompts off, the guide button stays. */
  quiet: boolean;
  /** The one-line welcome has been answered. */
  welcomed: boolean;
  /** Pages visited, with the last visit time. */
  seen: Partial<Record<PageId, number>>;
}

export const EMPTY_JOURNEY: Journey = { v: 2, done: {}, quiet: false, welcomed: false, seen: {} };

const isTask = (x: unknown): x is TaskId => typeof x === "string" && (TASKS as string[]).includes(x);
const isPage = (x: unknown): x is PageId => typeof x === "string" && (PAGES as string[]).includes(x);
const isTime = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;

/** Parses stored text. Anything corrupt, hand-edited or from another version becomes a fresh journey. */
export function parseJourney(raw: string | null): Journey {
  if (!raw) return EMPTY_JOURNEY;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== "object" || d.v !== 2) return EMPTY_JOURNEY;
    const done: Journey["done"] = {};
    if (d.done && typeof d.done === "object") {
      for (const [k, t] of Object.entries(d.done as Record<string, unknown>)) if (isTask(k) && isTime(t)) done[k] = t;
    }
    const seen: Journey["seen"] = {};
    if (d.seen && typeof d.seen === "object") {
      for (const [k, t] of Object.entries(d.seen as Record<string, unknown>)) if (isPage(k) && isTime(t)) seen[k] = t;
    }
    const j: Journey = { v: 2, done, seen, quiet: d.quiet === true, welcomed: d.welcomed === true };
    if (isSectionId(d.deliveredTo)) j.deliveredTo = d.deliveredTo;
    return j;
  } catch {
    return EMPTY_JOURNEY;
  }
}

export function serializeJourney(j: Journey): string {
  return JSON.stringify(j);
}

export const isDone = (j: Journey, task: TaskId) => j.done[task] !== undefined;

/** Marks a task done (the first time only: the receipt keeps the original time). */
export function complete(j: Journey, task: TaskId, now: number, extra: Partial<Pick<Journey, "deliveredTo">> = {}): Journey {
  if (isDone(j, task)) return j;
  return { ...j, ...extra, done: { ...j.done, [task]: now } };
}

export function markSeen(j: Journey, page: PageId, now: number): Journey {
  return { ...j, seen: { ...j.seen, [page]: now } };
}

export function setQuiet(j: Journey, quiet: boolean): Journey {
  return { ...j, quiet };
}

export function setWelcomed(j: Journey): Journey {
  return j.welcomed ? j : { ...j, welcomed: true };
}

/**
 * Facts the journey learns from the rest of the site, so nothing is stored
 * twice: the Old Greenhouse's letter already handed over in its first gali,
 * and the greenhouse tomato already sprouting in the planter.
 */
export interface Facts {
  /** The demo letter's delivery in the visitor's mohalla, if any. */
  delivery?: { t: number; to: SectionId };
  /** When the "Old greenhouse tomato" was planted, if it is in the planter. */
  tomatoPlantedAt?: number;
  now: number;
}

/** Milliseconds until a planted seed sprouts (GROWTH_AT_MS[1] in lib/data/parcels.ts). */
export const SPROUT_MS = 6_000;

export function withFacts(j: Journey, f: Facts): Journey {
  let out = j;
  if (f.delivery) out = complete(out, "delivered", f.delivery.t, out.deliveredTo ? {} : { deliveredTo: f.delivery.to });
  if (f.tomatoPlantedAt !== undefined && f.now - f.tomatoPlantedAt >= SPROUT_MS) out = complete(out, "house", f.tomatoPlantedAt + SPROUT_MS);
  return out;
}

export function cluesFound(j: Journey): ClueId[] {
  return CLUE_ORDER.filter((c) => isDone(j, c));
}

/** Clues still to find. Empty means the visitor can write the whole address. */
export function missingClues(j: Journey): ClueId[] {
  return CLUE_ORDER.filter((c) => !isDone(j, c));
}

/* ------------------------------------------------------------------ the envelope */

const letters = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");
const digits = (s: string) => s.replace(/[^0-9]/g, "");

export interface AddressCheck {
  lane: boolean;
  house: boolean;
  pin: boolean;
  ok: boolean;
}

/**
 * Checks what the visitor wrote on the envelope. Forgiving about how it is
 * written (case, spaces, "No.", "gali" or not), strict about what it says.
 */
export function checkAddress(lane: string, house: string, pin: string): AddressCheck {
  const l = letters(lane).replace(/gali$/, "");
  const r = {
    lane: l === "chameli" || l === "chamelli" || l === "chaameli",
    house: digits(house) === "12",
    pin: digits(pin) === "404007",
  };
  return { ...r, ok: r.lane && r.house && r.pin };
}

/** True for the Old Greenhouse's new address, however it was typed. */
export function isGreenhouseAddress(path: string): boolean {
  const clean = path.toLowerCase().replace(/\/+$/, "");
  return clean === GREENHOUSE_PATH;
}

/** True for the demo letter's (old) address: the only 404 that starts the story. */
export function isStoryLetter(path: string): boolean {
  return path.toLowerCase().replace(/\/+$/, "") === DEMO_LOST_PATH;
}

/* ------------------------------------------------------------------ progress */

export interface Step {
  /** The task this step completes. "receipt" is reading the shift receipt at the end. */
  task: TaskId | "receipt";
  page: PageId;
  href: string;
}

const STEP: Record<Exclude<TaskId, "secret">, Pick<Step, "page" | "href">> = {
  delivered: { page: "gali", href: DEMO_LOST_PATH },
  lane: { page: "stamps", href: "/stamps" },
  house: { page: "parcels", href: "/parcels" },
  pin: { page: "rates", href: "/rates" },
  addressed: { page: "home", href: "/#envelope" },
  finished: { page: "gali", href: GREENHOUSE_PATH },
};
const STEP_ORDER = ["delivered", "lane", "house", "pin", "addressed", "finished"] as const;

/** The single next thing to do, in story order. Null when the journey is over and the receipt read. */
export function nextStep(j: Journey): Step | null {
  for (const task of STEP_ORDER) if (!isDone(j, task)) return { task, ...STEP[task] };
  if (!j.seen.credits || j.seen.credits < (j.done.finished ?? 0)) return { task: "receipt", page: "credits", href: "/credits" };
  return null;
}

/** Stamps on the route card, in order. The secret stamp only appears once found. */
export function stampsFor(j: Journey): { task: TaskId; inked: boolean }[] {
  const list = STAMP_ORDER.map((task) => ({ task, inked: isDone(j, task) }));
  if (isDone(j, "secret")) list.push({ task: "secret", inked: true });
  return list;
}

export function progress(j: Journey): { done: number; total: number } {
  return { done: STAMP_ORDER.filter((t) => isDone(j, t)).length, total: STAMP_ORDER.length };
}

export function hasStarted(j: Journey): boolean {
  return Object.keys(j.done).some((t) => t !== "secret");
}
