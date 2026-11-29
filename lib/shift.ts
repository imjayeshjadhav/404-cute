import { STAFF, formatHour, onDuty, type Person } from "./data/staff";
import type { PageId, StaffId } from "./journey-model";

/**
 * Who guides the visitor depends on whose shift it is, by the visitor's own
 * clock (the same rota as /staff):
 *   06-10 Tanuja · 10-14 Tanuja, Ashwini · 14-18 Ashwini, Veena · 18-22 Veena, Jayesh · 22-06 Jayesh
 * Somebody is always on duty. Off-duty staff are asleep and leave a desk note.
 */
export const PERSON: Record<StaffId, Person> = Object.fromEntries(STAFF.map((p) => [p.id, p])) as Record<StaffId, Person>;

/** The page each person looks after. Pages without an owner are guided by whoever is on. */
export const OWNER: Partial<Record<PageId, StaffId>> = {
  home: "jayesh",
  gali: "jayesh",
  stamps: "tanuja",
  parcels: "ashwini",
  rates: "veena",
};

export function whoIsOn(hour: number): StaffId[] {
  return STAFF.filter((p) => onDuty(p, hour)).map((p) => p.id as StaffId);
}

/** Hours since this person clocked on (only meaningful while on duty). */
function hoursOn(id: StaffId, hour: number): number {
  return (((hour - PERSON[id].start) % 24) + 24) % 24;
}

/**
 * The face on the guide button: the page's owner if they are on duty,
 * otherwise whoever on duty clocked on most recently (the fresh one at the counter).
 */
export function leadGuide(page: PageId, hour: number): StaffId {
  const on = whoIsOn(hour);
  const owner = OWNER[page];
  if (owner && on.includes(owner)) return owner;
  return [...on].sort((a, b) => hoursOn(a, hour) - hoursOn(b, hour))[0] ?? "jayesh";
}

/** The other person on shift, if two are on. */
export function partner(lead: StaffId, hour: number): StaffId | null {
  return whoIsOn(hour).find((id) => id !== lead) ?? null;
}

/** "18:00": when an off-duty person is back. */
export function backAt(id: StaffId): string {
  return formatHour(PERSON[id].start);
}

/** Morning, afternoon, evening or night, for greetings. */
export function partOfDay(hour: number): "morning" | "afternoon" | "evening" | "night" {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 22) return "evening";
  return "night";
}
