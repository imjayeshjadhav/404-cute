import { firstInSession, readKey, writeKey } from "./store";

/**
 * Two small per-visitor things kept in the browser: how many visits the
 * visitor has made to the dead letter desk, and whether they turned sound on.
 * (The addresses they have lost live in lib/town.ts.) Everything is guarded,
 * so private windows and blocked storage just mean "first visit, sound off".
 */
export const VISITS_KEY = "chhotadakghar.visits";
export const SOUND_KEY = "chhotadakghar.sound";
const SESSION_KEY = "chhotadakghar.session";

export function getVisits(): number {
  return Number.parseInt(readKey(VISITS_KEY) ?? "0", 10) || 0;
}

/**
 * Counts one visit per browsing session (tab), not per page load. Reloading
 * the page, or typing a second invented address in the same tab, is the same
 * visit; opening the site again in a fresh tab is a new one.
 */
export function recordVisit(): number {
  const current = getVisits();
  if (!firstInSession(SESSION_KEY)) return Math.max(1, current);
  const next = current + 1;
  writeKey(VISITS_KEY, String(next));
  return next;
}

export function getSoundPref(): boolean {
  return readKey(SOUND_KEY) === "on";
}

export function setSoundPref(on: boolean) {
  writeKey(SOUND_KEY, on ? "on" : "off");
}
