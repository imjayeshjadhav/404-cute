/** The four staff of Chhota Dak Ghar and their shifts, shown on the rota at /staff. Hours are the visitor's local time. */
export type Animal = "mole" | "hedgehog" | "shrew" | "toad";

export interface Person {
  id: string;
  name: string;
  animal: Animal;
  role: string;
  bio: string;
  /** Shift start and end, in local hours 0-24. A shift may run past midnight (start > end). */
  start: number;
  end: number;
}

export const STAFF: Person[] = [
  {
    id: "jayesh",
    name: "Jayesh",
    animal: "mole",
    role: "Night-shift dakiya (postman), front counter and dead letter desk",
    bio: "A star-nosed mole who reads addresses with the pink star of feelers on his nose. He can't see much, but can tell “greenhouse” from “greenhus” in the dark.",
    start: 18,
    end: 6,
  },
  {
    id: "tanuja",
    name: "Tanuja",
    animal: "shrew",
    role: "Early shift, keeper of the register (the bahi-khata)",
    bio: "Writes every lost address into the old register, in pencil. Has never once been seen sitting down.",
    start: 6,
    end: 14,
  },
  {
    id: "ashwini",
    name: "Ashwini",
    animal: "hedgehog",
    role: "Day shift, Seeds & Parcels",
    bio: "Checks every packet for leaks and labels it in neat pencil. Prickly about labelling, gentle with bulbs.",
    start: 10,
    end: 18,
  },
  {
    id: "veena",
    name: "Veena",
    animal: "toad",
    role: "Late shift, Postal Rates",
    bio: "Weighs everything on her brass balance (tarazu) and naps beside it between parcels.",
    start: 14,
    end: 22,
  },
];

export function onDuty(person: Pick<Person, "start" | "end">, hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return person.start < person.end ? h >= person.start && h < person.end : h >= person.start || h < person.end;
}

/** Hours until this person's status next changes (they clock on, or clock off). */
export function hoursUntilChange(person: Pick<Person, "start" | "end">, hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const target = onDuty(person, h) ? person.end : person.start;
  return (target - h + 24) % 24 || 24;
}

/** Local time as a decimal hour, from a Date. */
export function decimalHour(date: Date): number {
  return date.getHours() + date.getMinutes() / 60;
}

export function formatHour(h: number): string {
  const hh = ((Math.floor(h) % 24) + 24) % 24;
  return `${String(hh).padStart(2, "0")}:00`;
}
