import { isSectionId, type SectionId } from "./sections";

/**
 * The visitor's journey: "The letter for the Old Greenhouse". Pure functions
 * only (parse, validate, update, decide what's next), so the whole game is unit
 * tested without a browser. Storage lives in lib/journey.ts.
 *
 * Nothing is ever locked. Tasks can be done in any order; only the finale needs
 * the three clues and a carrier, and the guide says exactly which are missing.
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

export type StaffId ="jayesh" | "tanuja" | "ashwini" | "veena";
export const STAFF_IDS: StaffId[] = ["jayesh", "tanuja", "ashwini", "veena"];

/**
 * Things the visitor does. Each one earns a stamp on the route card, except
 * "signed" (taking the letter) and the hidden "secret".
 */
export type TaskId = "signed" | "delivered" | "register" | "planted" | "paid" | "carrier" | "finished" | "secret";
const TASKS: TaskId[] = ["signed", "delivered", "register", "planted", "paid", "carrier", "finished", "secret"];

/** The route card's stamp boxes, in story order. */
export const STAMP_ORDER: TaskId[] = ["delivered", "register", "planted", "paid", "carrier", "finished"];

/** The three lines of the Old Greenhouse's new address. */
export type ClueId = "lane" | "house" | "pin";
export const CLUE_ORDER: ClueId[] = ["lane", "house", "pin"];
export const CLUE_TASK: Record<ClueId, TaskId> = { lane: "register", house: "planted", pin: "paid" };
export const CLUE_TEXT: Record<ClueId, string> = {
  lane: "Gali No. 404",
  house: "The planter, Seeds & Parcels",
  pin: "PIN 404 007",
};
/** Who gives each clue. */
export const CLUE_GIVER: Record<ClueId, StaffId> = { lane: "tanuja", house: "ashwini", pin: "veena" };

export const NEW_ADDRESS = `${CLUE_TEXT.house}, ${CLUE_TEXT.lane}, ${CLUE_TEXT.pin}`;

export interface Journey {
  v: 1;
  /** When each task was done, ms since the epoch. */
  done: Partial<Record<TaskId, number>>;
  /** Who agreed to carry the letter. */
  carrier?: StaffId;
  /** Where the visitor's own lost letter was handed in (the 404 delivery). */
  deliveredTo?: SectionId;
  /** Postage paid at Veena's balance, in annas. */
  postage?: number;
  /** "Just looking around": story prompts off, the guide button stays. */
  quiet: boolean;
  /** The welcome has been shown (or dismissed) once. */
  welcomed: boolean;
  /** Pages visited, with the last visit time. */
  seen: Partial<Record<PageId, number>>;
}

export const EMPTY_JOURNEY: Journey = { v: 1, done: {}, quiet: false, welcomed: false, seen: {} };

const isTask = (x: unknown): x is TaskId => typeof x === "string" && (TASKS as string[]).includes(x);
const isPage = (x: unknown): x is PageId => typeof x === "string" && (PAGES as string[]).includes(x);
export const isStaffId = (x: unknown): x is StaffId => typeof x === "string" && (STAFF_IDS as string[]).includes(x);
const isTime = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;

/** Parses stored text. Anything corrupt, hand-edited or from another version becomes a fresh journey. */
export function parseJourney(raw: string | null): Journey {
  if (!raw) return EMPTY_JOURNEY;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== "object" || d.v !== 1) return EMPTY_JOURNEY;
    const done: Journey["done"] = {};
    if (d.done && typeof d.done === "object") {
      for (const [k, t] of Object.entries(d.done as Record<string, unknown>)) if (isTask(k) && isTime(t)) done[k] = t;
    }
    const seen: Journey["seen"] = {};
    if (d.seen && typeof d.seen === "object") {
      for (const [k, t] of Object.entries(d.seen as Record<string, unknown>)) if (isPage(k) && isTime(t)) seen[k] = t;
    }
    const j: Journey = { v: 1, done, seen, quiet: d.quiet === true, welcomed: d.welcomed === true };
    if (isStaffId(d.carrier)) j.carrier = d.carrier;
    if (isSectionId(d.deliveredTo)) j.deliveredTo = d.deliveredTo;
    if (typeof d.postage === "number" && Number.isInteger(d.postage) && d.postage >= 0 && d.postage <= 9999) j.postage = d.postage;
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
export function complete(j: Journey, task: TaskId, now: number, extra: Partial<Pick<Journey, "carrier" | "deliveredTo" | "postage">> = {}): Journey {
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
 * twice: a letter already handed over in the gali, and the greenhouse tomato
 * already sprouting in the planter.
 */
export interface Facts {
  /** The earliest delivery in the visitor's mohalla, if any. */
  delivery?: { t: number; to: SectionId };
  /** When the "Old greenhouse tomato" was planted, if it is in the planter. */
  tomatoPlantedAt?: number;
  /** Now, to tell whether that tomato has sprouted yet (its label is the clue). */
  now: number;
}

/** Milliseconds until a planted seed sprouts (see GROWTH_AT_MS[1] in lib/data/parcels.ts). */
export const SPROUT_MS = 6_000;

/** The journey as the game sees it: stored tasks plus what the site already knows. */
export function withFacts(j: Journey, f: Facts): Journey {
  let out = j;
  if (f.delivery) out = complete(out, "delivered", f.delivery.t, out.deliveredTo ? {} : { deliveredTo: f.delivery.to });
  if (f.tomatoPlantedAt !== undefined && f.now - f.tomatoPlantedAt >= SPROUT_MS) out = complete(out, "planted", f.tomatoPlantedAt + SPROUT_MS);
  return out;
}

export function cluesFound(j: Journey): ClueId[] {
  return CLUE_ORDER.filter((c) => isDone(j, CLUE_TASK[c]));
}

/** What still stands between the visitor and the finale. Empty means ready. */
export type Missing = ClueId | "carrier";
export function missingForFinale(j: Journey): Missing[] {
  const out: Missing[] = CLUE_ORDER.filter((c) => !isDone(j, CLUE_TASK[c]));
  if (!isDone(j, "carrier")) out.push("carrier");
  return out;
}

export interface Step {
  /** The task this step completes. "receipt" is reading the shift receipt at the end. */
  task: TaskId | "receipt";
  page: PageId;
  href: string;
}

const STEP_PAGE: Record<Exclude<TaskId, "signed" | "secret">, Pick<Step, "page" | "href">> = {
  delivered: { page: "gali", href: "/letters/to-the-old-greenhouse" },
  register: { page: "stamps", href: "/stamps" },
  planted: { page: "parcels", href: "/parcels" },
  paid: { page: "rates", href: "/rates" },
  carrier: { page: "staff", href: "/staff" },
  finished: { page: "parcels", href: "/parcels" },
};
const STEP_ORDER = ["delivered", "register", "planted", "paid", "carrier", "finished"] as const;

/** The single next thing to do, in story order. Null when the journey is over and the receipt read. */
export function nextStep(j: Journey): Step | null {
  for (const task of STEP_ORDER) if (!isDone(j, task)) return { task, ...STEP_PAGE[task] };
  if (!j.seen.credits || j.seen.credits < (j.done.finished ?? 0)) return { task: "receipt", page: "credits", href: "/credits" };
  return null;
}

/** Stamps on the route card, in order: which are inked. The secret stamp only appears once found. */
export function stampsFor(j: Journey): { task: TaskId; inked: boolean }[] {
  const list = STAMP_ORDER.map((task) => ({ task, inked: isDone(j, task) }));
  if (isDone(j, "secret")) list.push({ task: "secret", inked: true });
  return list;
}

/** How far along the visitor is, for "2 of 6". */
export function progress(j: Journey): { done: number; total: number } {
  return { done: STAMP_ORDER.filter((t) => isDone(j, t)).length, total: STAMP_ORDER.length };
}

/** True once the visitor has done anything at all (for "Continue" vs "Start"). */
export function hasStarted(j: Journey): boolean {
  return Object.keys(j.done).length > 0;
}
