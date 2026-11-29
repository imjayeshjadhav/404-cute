import { notify, readKey, writeKey } from "./store";
import {
  EMPTY_JOURNEY,
  complete,
  isDone,
  markSeen,
  parseJourney,
  serializeJourney,
  setQuiet,
  setWelcomed,
  type Journey,
  type PageId,
  type TaskId,
} from "./journey-model";

/**
 * Browser storage for the journey. When storage is blocked (private windows,
 * locked-down browsers) the journey still works for this tab: it is kept in
 * memory and simply forgotten on reload.
 */
export const JOURNEY_KEY = "chhotadakghar.journey";
/** Fired when a task is newly done, so the guide can say something once. */
export const TASK_EVENT = "chhotadakghar:task";

/** Any control on a page can open the guide (e.g. the gali dock on phones). */
export const OPEN_GUIDE_EVENT = "chhotadakghar:open-guide";

export function openGuide() {
  try {
    window.dispatchEvent(new Event(OPEN_GUIDE_EVENT));
  } catch {
    /* no window */
  }
}

let memory: string | null = null;

export function readJourneyRaw(): string | null {
  return readKey(JOURNEY_KEY) ?? memory;
}

export function loadJourney(): Journey {
  return parseJourney(readJourneyRaw());
}

function save(j: Journey) {
  const raw = serializeJourney(j);
  memory = raw;
  writeKey(JOURNEY_KEY, raw); // also notifies subscribers
}

/** Marks a task done. Returns true the first time, and tells the guide. */
export function completeTask(task: TaskId, extra: Parameters<typeof complete>[3] = {}): boolean {
  const j = loadJourney();
  if (isDone(j, task)) return false;
  save(complete(j, task, Date.now(), extra));
  try {
    window.dispatchEvent(new CustomEvent(TASK_EVENT, { detail: task }));
  } catch {
    /* no window */
  }
  return true;
}

export function recordPageSeen(page: PageId) {
  save(markSeen(loadJourney(), page, Date.now()));
}

export function setQuietMode(quiet: boolean) {
  save(setQuiet(loadJourney(), quiet));
}

export function markWelcomed() {
  const j = loadJourney();
  if (!j.welcomed) save(setWelcomed(j));
}

/** Starts the story over (kept for the receipt's "Work another shift"). */
export function resetJourney() {
  const quiet = loadJourney().quiet;
  save({ ...EMPTY_JOURNEY, quiet });
  notify();
}
