import { SECTION_BY_ID, type SectionId } from "./sections";
import { hashString, type SortOutcome } from "./sorter";

/**
 * Marlo is a star-nosed mole on the night shift at the dead letter desk.
 * Kind, a bit fussy about postal procedure, reads by nose rather than eyes.
 */

function pick<T>(list: T[], seed: number): T {
  return list[seed % list.length];
}

/** Why Marlo thinks the letter belongs in a drawer, in plain words. */
export function explainGuess(outcome: SortOutcome): string {
  const section = SECTION_BY_ID[outcome.best.id];
  if (!outcome.confident || !outcome.best.reason) {
    return "I can't make out the address, so I'd start at the front counter.";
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
export function greeting(visits: number): string {
  if (visits >= 3) return "Our regular! Another letter for you to sort. There's a stamp in it for you this time.";
  if (visits === 2) return "You again? Two lost letters in one week. I've kept the kettle on.";
  return "Evening. This letter is for a page that moved out. Will you help me sort it?";
}

export function holdingLine(): string {
  return "Lovely, you've got it. Now choose a pigeonhole. I've circled my best guess in pencil.";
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
  if (!confident) return `Into ${d.label} it goes. Your guess is as good as mine, and now it's official.`;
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

/**
 * The forwarding note written by the page that moved out.
 * Varies by address and by visit, so a third visit still surprises.
 */
export function tenantNote(outcome: SortOutcome, visits: number): { lines: string[]; signoff: string } {
  const seed = hashString(outcome.address);
  const dest = SECTION_BY_ID[outcome.best.id];
  const where = outcome.address;

  if (visits >= 3) {
    return {
      lines: [
        "To the kind visitor who keeps finding my old address:",
        "I've moved three times now, and you've followed me every time.",
        `Marlo says you can keep a stamp. I left it in the Stamp Album.`,
      ],
      signoff: `With love, the page formerly at ${where}`,
    };
  }
  if (visits === 2) {
    return {
      lines: [
        "P.S. to my last note:",
        pick(
          [
            "I left the kettle and a jar of buttons. The buttons are for Marlo.",
            "The new place has a window. It's a round one, like a stamp.",
            "Someone keeps knocking on my old door. Is it you? Hello!",
          ],
          seed,
        ),
        `If you're lost, ${dest.label} still knows where I am.`,
      ],
      signoff: "Forever forwarding, the page that moved",
    };
  }
  return {
    lines: [
      "Dear postie,",
      pick(
        [
          "I've packed up and moved. The old burrow was damp and the links kept flooding.",
          "I outgrew the old address. Too many visitors, not enough shelf space.",
          "I moved somewhere with better light. The worms were very loud at night.",
        ],
        seed,
      ),
      outcome.confident
        ? `Please forward anything for me to ${dest.label}. They'll know what to do.`
        : "I didn't leave a forwarding address. Sorry! Try the front counter.",
    ],
    signoff: `The page formerly at ${where}`,
  };
}
