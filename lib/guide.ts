import { SECTION_BY_ID } from "./sections";
import { formatPin, hashString, type SortOutcome } from "./sorter";
import { doorsBetween, type Destination, type PlanHouse, type StreetPlan } from "./street/plan";
import type { AddressKind } from "./street/kinds";

/**
 * Jayesh is a star-nosed mole and the night-shift dakiya (postman) at Chhota
 * Dak Ghar. Kind, a little fussy about postal procedure, and he reads
 * addresses by nose rather than by eye. All of his lines live here.
 *
 * Every line that states a fact is built from something the engine really
 * found. The notes from "former tenants" are fiction, written in the first
 * person by an imaginary page, and the interface labels them that way.
 */
function pick<T>(list: T[], seed: number): T {
  return list[seed % list.length];
}

function fill(template: string, word: string, extra: Record<string, string | number> = {}): string {
  let out = template.replace(/\{w\}/g, word);
  for (const [k, v] of Object.entries(extra)) out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
  return out;
}

/** Why Jayesh thinks a letter belongs in a house, in plain words. */
export function explainGuess(outcome: SortOutcome): string {
  const section = SECTION_BY_ID[outcome.best.id];
  if (!outcome.confident || !outcome.best.reason) {
    return "The pencil is too smudged for me to read, so I'd start at the front counter. Or knock on a few doors and see who sounds like what you were after.";
  }
  const { word, keyword, kind } = outcome.best.reason;
  if (kind === "exact" && word === keyword) return `The address says “${word}”, and that's ${section.label} business.`;
  if (kind === "close") return `The pencil's smudged, but “${word}” reads like “${keyword}” to me. That's ${section.label}.`;
  return `“${word}” sounds like ${section.label} to me.`;
}

/**
 * What the person on shift says on arrival, by visit number and by how readable
 * the address is. `intro` is how they introduce themselves ("I'm Tanuja, ...").
 */
export function arrivalLine(visits: number, plan: StreetPlan, ghosts: number, intro = "I'm Jayesh, the night-shift dakiya."): string {
  if (plan.greenhouse) return `${intro} Chameli Gali! The lit house at the end is the Old Greenhouse. Walk there, knock, and hand the letter over.`;
  const readable = plan.destination.confident;
  const door = "That door at the end is your address.";
  if (visits >= 3) {
    return readable
      ? `Namaste again! I've lit the lamps for you. ${door} Walk me back down the gali.`
      : "Namaste again! I've lit the lamps. I can't read this plate, so knock on whatever sounds like what you were after.";
  }
  if (visits === 2) {
    const memory = ghosts > 0 ? ` I've kept your old addresses at the far end of the gali.` : "";
    return readable
      ? `You again! The gali remembers you.${memory} ${door} Try the letterbox on any door.`
      : `You again! The gali remembers you.${memory} I can't read this plate, so try the letterbox on a few doors.`;
  }
  return readable
    ? `Namaste! ${intro} ${door} Nobody's home. Walk with me and knock on a few doors: someone will know where it went.`
    : `Namaste! ${intro} This address is too smudged for me to read. Walk with me and knock on whatever sounds like what you were after.`;
}

export function arriveAtLine(house: PlanHouse, plan: StreetPlan): string {
  if (house.type === "lot" && house.lot?.letterDoor) return `Number ${house.plate}: your letter's door, ${house.lot.prefix}.`;
  if (house.type === "lot") return `Number ${house.plate}: an empty plot at ${house.lot?.prefix ?? "this spot"}.`;
  if (house.type === "ghost") return `Number ${house.plate}: a ghost house for ${house.label}, an address you lost earlier.`;
  const s = house.sectionId ? SECTION_BY_ID[house.sectionId] : null;
  const here = s ? `Number ${house.plate}: ${s.label}.` : `Number ${house.plate}.`;
  const dest = plan.destination;
  return dest.confident && house.sectionId === dest.sectionId ? `${here} This one has your word on its wall.` : here;
}

/** A line about what the engine found in the address. */
export function kindLine(kind: AddressKind, plan: StreetPlan): string {
  switch (kind) {
    case "probe":
      return "Plenty of strangers try this door, so I've locked it. Nothing is hidden behind it, I promise. Your letter is safe.";
    case "case":
      return "Mind the capital letters: that house exists, if you write the address in lowercase.";
    case "nested":
      return `The first part of this address is a real house. It's only the room inside that doesn't exist, so I've put your door in its back garden.`;
    case "typo":
      return "The plate is smudged, but I can tell which house it was meant for.";
    case "file":
      return "This looks like a file, not a page. This post office only delivers pages, so the plot has a crate on it.";
    case "dated":
      return "A dated address, like an old newspaper article. The gali has changed a lot since then.";
    case "uuid":
      return "A machine wrote this address, not a person. The plot is tangled in its paper tape.";
    case "numeric":
      return `A number. There are only ${plan.houses.filter((h) => h.type === "real" || h.type === "counter").length} real houses on this gali, so it was never going to be easy.`;
    case "deep":
      return `A long address makes a long lane: ${plan.segments.length} parts deep, and not one of them exists.`;
    case "unicode":
      return "This address is written in a script my pencil can't draw, so I've copied its shape as best I can.";
    default:
      return "Nobody has lived at this address.";
  }
}

function directionWord(dir: "left" | "right" | "here"): string {
  return dir === "left" ? "to the left" : dir === "right" ? "to the right" : "right here";
}

/** When a letter is handed to a house that is not the right one. */
export function nudgeLine(house: PlanHouse, plan: StreetPlan, houses: PlanHouse[]): string {
  const dest = plan.destination;
  const s = SECTION_BY_ID[dest.sectionId];
  const { count, dir } = doorsBetween(houses, house.id, dest.houseId);
  const where = `${count} ${count === 1 ? "door" : "doors"} ${directionWord(dir)}`;
  const own = house.sectionId ? SECTION_BY_ID[house.sectionId].label : "this house";
  if (dest.basis === "case") return `Not ours, says ${own}. Mind the capitals: it's ${s.label}, ${where}.`;
  if (dest.basis === "parent") return `Not ours, says ${own}. The first part of your address is ${s.label}, ${where}.`;
  const why = dest.evidence ? ` “${dest.word}” is on its shelf, in “${dest.evidence}”.` : dest.word ? ` It's the one for “${dest.word}”.` : "";
  return `Not ours, says ${own}. Try ${s.label}, ${where}.${why}`;
}

/** Screen-reader announcement once the letter has been handed over. */
export function deliveredLine(house: PlanHouse, plan: StreetPlan): string {
  const s = house.sectionId ? SECTION_BY_ID[house.sectionId] : null;
  if (!s) return "Delivered.";
  if (!plan.destination.confident) return `You were ${s.intent}? Then ${s.label} it is. Delivered.`;
  return `Delivered to ${s.label}.`;
}

export function peekHint(visits: number): string {
  return visits >= 2 ? "Try the brass letterbox on any door: press P." : "";
}

/** Facts about the empty plots, for the knock panel. All derived from the engine. */
export function lotFacts(house: PlanHouse, plan: StreetPlan): string {
  const lot = house.lot;
  if (!lot) return "";
  if (lot.collapsed) return `${lot.collapsed} more empty plots lie between here and your letter's door. None of them exist on this site either.`;
  if (lot.letterDoor) return `No page lives at ${lot.prefix}. PIN ${formatPin(plan.pin)}, case closed, door still standing.`;
  return `Nobody has ever lived at ${lot.prefix}: this part of your address is not a page on this site.`;
}

const FIRST_NOTES = [
  "I moved out because the {w} kept leaking in the monsoon.",
  "Everything was lovely until the {w} got loud at night.",
  "I outgrew the old address. The {w} needed more room.",
  "The {w} and I had a disagreement about the verandah.",
  "I left in a hurry and forgot the {w}. Please keep it dry.",
  "Too many visitors asking about the {w}. I needed a quieter gali.",
];

const SECOND_NOTES = [
  "P.S. I took the {w} with me. Please don't tell the landlord.",
  "P.S. The new place has a round window, and the {w} fits it perfectly.",
  "P.S. Someone keeps knocking on my old door asking for the {w}. Is that you?",
  "P.S. I left a tin of biscuits for Jayesh, and the {w} for whoever wants it.",
];

const REGULAR_NOTES = [
  "You again! The {w} says hello. It has learned to whistle.",
  "I've moved {n} times now, and you've followed me every time.",
  "The {w} is thriving. I have never been so surprised by a {w}.",
  "Jayesh says you can stop reading my notes about the {w}. Jayesh is wrong. Keep going.",
  "Chai is on me when you find my new address. The {w} insists.",
];

function addressWords(outcome: SortOutcome): string[] {
  return outcome.words.filter((w) => w.length >= 3 && !/^\d+$/.test(w));
}

/**
 * The note left behind by the page that moved out (fiction, in the page's own
 * voice). Built from the words in the broken address and the visit number, so
 * every invented address gets a different note and a third visit says
 * something new.
 */
export function tenantNote(outcome: SortOutcome, visits: number): { lines: string[]; signoff: string } {
  const seed = hashString(outcome.address);
  const words = addressWords(outcome);
  const word = words.length ? words[seed % words.length] : "furniture";
  const dest = SECTION_BY_ID[outcome.best.id];
  const where = outcome.address;

  if (visits >= 3) {
    return {
      lines: [
        "To the kind visitor who keeps finding my old address:",
        fill(pick(REGULAR_NOTES, seed + visits), word, { n: visits }),
        "Your old addresses are all in your mohalla now, under the lamps.",
      ],
      signoff: `With love, the page formerly at ${where}`,
    };
  }
  if (visits === 2) {
    return {
      lines: [
        "P.S. to my last note:",
        fill(pick(SECOND_NOTES, seed), word),
        outcome.confident ? `If you're lost, ${dest.label} still knows where I am.` : "If you're lost, the front counter will know.",
      ],
      signoff: "Forever forwarding, the page that moved",
    };
  }
  return {
    lines: [
      "Dear dakiya,",
      fill(pick(FIRST_NOTES, seed), word),
      outcome.confident
        ? `Please forward anything for me to ${dest.label}. They'll know what to do.`
        : "I didn't leave a forwarding address. Sorry! Try the front counter.",
    ],
    signoff: `The page formerly at ${where}`,
  };
}

/** Why Jayesh thinks a house is the right one, in terms of what the engine actually found. */
export function whyLine(dest: Destination): string {
  switch (dest.basis) {
    case "text":
      return dest.evidence
        ? `\u201c${dest.word}\u201d really is on this page, in \u201c${dest.evidence}\u201d.`
        : `\u201c${dest.word}\u201d is a word this page is about.`;
    case "keyword":
      return `\u201c${dest.word}\u201d is the kind of word this page is about.`;
    case "typo":
      return `\u201c${dest.word}\u201d looks like a smudged version of a word this page is about.`;
    case "case":
      return "The address is a real page, written with the wrong capital letters.";
    case "parent":
      return `The first part of the address, \u201c${dest.word}\u201d, is this real page.`;
    default:
      return "Nothing in the address points here, so any house will do.";
  }
}
