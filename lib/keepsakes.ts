/**
 * Small per-visitor keepsakes kept in localStorage: how many times you've
 * visited the dead letter desk, and the stamps you've earned there.
 * Every read and write is guarded, so private windows and blocked storage
 * just mean "first visit, no stamps" instead of an error.
 */

export type StampId = "first-delivery" | "lamp-reader" | "regular" | "lost-again";

export interface StampInfo {
  id: StampId;
  name: string;
  how: string;
  colour: string;
  motif: "envelope" | "lamp" | "mole" | "key";
  value: string;
}

export const STAMPS: StampInfo[] = [
  { id: "first-delivery", name: "First delivery", how: "Sort a lost letter into the right drawer.", colour: "#C21E46", motif: "envelope", value: "1a" },
  { id: "lamp-reader", name: "Lamp reader", how: "Hold a lost letter up to Marlo's lamp.", colour: "#2F4D8F", motif: "lamp", value: "2a" },
  { id: "lost-again", name: "Lost again", how: "Visit the dead letter desk a second time.", colour: "#256B3E", motif: "key", value: "3a" },
  { id: "regular", name: "Regular customer", how: "Visit the dead letter desk three times.", colour: "#5A3E2E", motif: "mole", value: "404" },
];

const VISITS_KEY = "underburrow.visits";
const STAMPS_KEY = "underburrow.stamps";
const SOUND_KEY = "underburrow.sound";
const EVENT = "underburrow:stamps";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: keep going without it */
  }
}

export function recordVisit(): number {
  const visits = (Number.parseInt(read(VISITS_KEY) ?? "0", 10) || 0) + 1;
  write(VISITS_KEY, String(visits));
  return visits;
}

export function getStamps(): StampId[] {
  try {
    const parsed = JSON.parse(read(STAMPS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((s): s is StampId => STAMPS.some((x) => x.id === s)) : [];
  } catch {
    return [];
  }
}

/** Award a stamp. Returns true only if it is new. */
export function awardStamp(id: StampId): boolean {
  const current = getStamps();
  if (current.includes(id)) return false;
  write(STAMPS_KEY, JSON.stringify([...current, id]));
  try {
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch {
    /* ignore */
  }
  return true;
}

export function clearStamps() {
  write(STAMPS_KEY, "[]");
  write(VISITS_KEY, "0");
  try {
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch {
    /* ignore */
  }
}

export function onStampsChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function getSoundPref(): boolean {
  return read(SOUND_KEY) === "on";
}

export function setSoundPref(on: boolean) {
  write(SOUND_KEY, on ? "on" : "off");
}
