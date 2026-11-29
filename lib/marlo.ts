import { SECTION_BY_ID, type SectionId } from "./sections";
import { hashString, type SortOutcome } from "./sorter";

/**
 * Marlo is a star-nosed mole on the night shift at the dead letter desk.
 * Kind, a bit fussy about postal procedure, reads by nose rather than eyes.
 */

function pick<T>(list: T[], seed: number): T {
  return list[seed % list.length];
}

/** Fill {w} with a word from the lost address. */
function fill(template: string, word: string, extra: Record<string, string | number> = {}): string {
  let out = template.replace(/\{w\}/g, word);
  for (const [k, v] of Object.entries(extra)) out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
  return out;
}

/** Why Marlo thinks the letter belongs in a drawer, in plain words. */
export function explainGuess(outcome: SortOutcome): string {
  const section = SECTION_BY_ID[outcome.best.id];
  if (!outcome.confident || !outcome.best.reason) {
    return "The pencil is too smudged for me to read, so I'd go out through the front counter. Or tell me what you were after: each drawer says who it's for.";
  }
  const { word, keyword, kind } = outcome.best.reason;
  if (kind === "exact" && word === keyword) {
    return `The address says “${word}”, and that's ${section.label} business.`;
  }
  if (kind === "close") {
    return `The pencil's smudged, but “${word}” reads like “${keyword}” to me. That's ${section.label}.`;
  }
  return `“${word}” sounds like ${section.label} to me.`;
}

/** First thing Marlo says, depending on how many times you've visited the desk. */
export function greeting(visits: number, readable = true): string {
  if (!readable) {
    if (visits >= 3) return "Our regular! Smudged address, though. Which drawer sounds like you?";
    if (visits === 2) return "You again! Smudged address, though. Which drawer sounds like you?";
    return "Smudged beyond reading! Which drawer sounds like what you were after?";
  }
  if (visits >= 3) return "Our regular! Another letter for you to sort. There's a stamp in it for you this time.";
  if (visits === 2) return "You again? Two lost letters, two visits. I've kept the kettle on.";
  return "Evening. This letter is for a page that moved out. Will you help me sort it?";
}

export function holdingLine(readable = true): string {
  return readable
    ? "Lovely, you've got it. Now choose a pigeonhole. I've circled my best guess in pencil."
    : "Lovely, you've got it. I can't read it, so go by what each drawer says it's for.";
}

export function wrongLine(chosen: SectionId, best: SectionId, attempt: number): string {
  const c = SECTION_BY_ID[chosen];
  const b = SECTION_BY_ID[best];
  if (attempt >= 2) {
    return `Still not that one. ${c.keeper} would only send it back. Try ${b.label}, the drawer with my pencil circle.`;
  }
  return `Ooh, not ${c.label}. ${c.keeper} sorts those. Try the circled drawer, ${b.label}.`;
}

export function sortedLine(dest: SectionId, confident: boolean): string {
  const d = SECTION_BY_ID[dest];
  if (!confident) return `You were ${d.intent}? Then ${d.label} it is. Stamped and forwarded.`;
  return `Stamped and forwarded to ${d.label}. Follow it and you'll be back above ground.`;
}

export function cancelLine(): string {
  return "Back on the counter it goes. Pick it up again whenever you're ready.";
}

export function lampLine(on: boolean): string {
  return on
    ? "Hold it to the lamp. There's a note from the page that used to live there."
    : "Lamp's off. The note's still there if you look again.";
}

/** Words from the lost address, safe to drop into a sentence. */
function addressWords(outcome: SortOutcome): string[] {
  return outcome.words.filter((w) => w.length >= 3 && !/^\d+$/.test(w));
}

const FIRST_NOTES = [
  "I moved out because the {w} kept leaking into the burrow.",
  "Everything was lovely until the {w} got loud at night.",
  "I outgrew the old address. The {w} needed more shelf space.",
  "The {w} and I had a disagreement about the shelves.",
  "I left in a hurry and forgot the {w}. Please keep it dry.",
  "Too many visitors asking about the {w}. I needed a quieter drawer.",
];

const SECOND_NOTES = [
  "P.S. I took the {w} with me. Please don't tell the landlord.",
  "P.S. The new place has a round window, and the {w} fits it perfectly.",
  "P.S. Someone keeps knocking on my old door asking for the {w}. Is that you?",
  "P.S. I left a jar of buttons for Marlo, and the {w} for whoever wants it.",
];

const REGULAR_NOTES = [
  "You again! The {w} says hello. It has learned to whistle.",
  "I've moved {n} times now, and you've followed me every time.",
  "There's a stamp waiting in the album. The {w} chose it.",
  "Marlo says you can stop reading my notes about the {w}. Marlo is wrong. Keep going.",
  "The {w} is thriving. I have never been so surprised by a {w}.",
];

/**
 * The forwarding note written by the page that moved out. Built from the
 * words in the broken address and the visit number, so every invented URL
 * gets a different note and a third visit still has something new to say.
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
        "Marlo says you've earned a stamp. It's in the Stamp Album.",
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
      "Dear postie,",
      fill(pick(FIRST_NOTES, seed), word),
      outcome.confident
        ? `Please forward anything for me to ${dest.label}. They'll know what to do.`
        : "I didn't leave a forwarding address. Sorry! Try the front counter.",
    ],
    signoff: `The page formerly at ${where}`,
  };
}
