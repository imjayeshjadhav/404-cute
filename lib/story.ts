import {
  CLUE_GIVER,
  CLUE_TEXT,
  NEW_ADDRESS,
  cluesFound,
  isDone,
  missingForFinale,
  nextStep,
  type ClueId,
  type Journey,
  type Missing,
  type PageId,
  type StaffId,
  type TaskId,
} from "./journey-model";
import { OWNER, backAt, partOfDay, whoIsOn } from "./shift";
import { SECTION_BY_ID } from "./sections";

/**
 * Everything the four staff say, as pure functions of (page, who is on shift,
 * journey). Plain, short English: a visitor must always know where they are,
 * what they can do, and what to do next. Each line is at most two sentences.
 *
 *   Jayesh  (mole, nights)       the storyteller: kind, fussy postal talk
 *   Tanuja  (shrew, early)       the quick one: short bursts, directions and hints
 *   Ashwini (hedgehog, day)      warm, prickly about labels and watering
 *   Veena   (toad, late)         precise, dry jokes about annas, naps between parcels
 */

export interface Line {
  who: StaffId;
  text: string;
}

export const NAME: Record<StaffId, string> = { jayesh: "Jayesh", tanuja: "Tanuja", ashwini: "Ashwini", veena: "Veena" };
export const JOB: Record<StaffId, string> = {
  jayesh: "night postman",
  tanuja: "keeper of the register",
  ashwini: "Seeds & Parcels",
  veena: "Postal Rates",
};

/** Where am I? A place name and one plain sentence, for every page. */
export const PLACE: Record<PageId, { name: string; where: string }> = {
  home: { name: "The front counter", where: "The front desk of Chhota Dak Ghar, the little post office. Every story here starts at this counter." },
  gali: { name: "The dead letter desk", where: "This page doesn't exist, so your address became a lane of houses. Each house is a real page of this site." },
  stamps: { name: "Tanuja's register", where: "The register of every address that ever got lost here, drawn as a little neighbourhood: your mohalla." },
  parcels: { name: "Ashwini's seed shop", where: "Seeds & Parcels: a shelf of seed packets and a planter. Plant a seed and it grows in real time." },
  rates: { name: "Veena's balance", where: "Postal Rates: put things on the brass balance and the board works out the price in annas." },
  staff: { name: "The staff rota", where: "Who works here, and who is on shift right now by your own clock." },
  credits: { name: "The shift receipt", where: "A receipt of your shift, then who made this site and with what." },
};

/** "Show me" targets: element ids on each page. */
export interface Action {
  label: string;
  target: string;
}

/** What can I do here? One to three plain actions for each page, given the journey. */
export function canDo(page: PageId, j: Journey): Action[] {
  switch (page) {
    case "home":
      return [
        { label: "Read Jayesh's note and take the letter", target: "prologue" },
        { label: "Type any address to see its lane of houses", target: "street-preview" },
      ];
    case "gali":
      return [
        { label: "Walk along the lane with the arrow buttons (or the ← → keys)", target: "gali-dock" },
        { label: "Knock on a door to learn which page lives there", target: "gali-dock" },
        { label: "Hand your letter to the house it belongs to", target: "gali-dock" },
      ];
    case "stamps":
      return isDone(j, "register")
        ? [{ label: "Look through every address you have lost", target: "register" }]
        : [{ label: "Tap the faint house: the Old Greenhouse's entry", target: "register" }];
    case "parcels":
      if (isDone(j, "planted") && missingForFinale(j).length === 0 && !isDone(j, "finished")) {
        return [{ label: "Hand the letter to the Old Greenhouse (the planter)", target: "deliver-greenhouse" }];
      }
      return [
        { label: "Pick the “Old greenhouse tomato” packet and plant it", target: "shelf-title" },
        { label: "Watch it sprout, then read its label", target: "planter-title" },
      ];
    case "rates":
      return [
        { label: "Put things on the balance with the + buttons", target: "board-title" },
        { label: "Get the greenhouse letter stamped “paid”", target: "pay-postage" },
      ];
    case "staff":
      return [
        { label: "See who is awake right now", target: "rota-title" },
        { label: "Ask whoever is on shift to carry the letter", target: "carry-it" },
      ];
    case "credits":
      return [{ label: "Read your shift receipt", target: "receipt-title" }];
  }
}

const STEP_LABEL: Record<string, string> = {
  delivered: "Hand a letter over in the gali",
  register: "Visit Tanuja's register",
  planted: "Plant the greenhouse tomato at Seeds & Parcels",
  paid: "Get the letter stamped at Postal Rates",
  carrier: "Find someone on shift to carry it",
  finished: "Deliver the letter at Seeds & Parcels",
  receipt: "Collect your shift receipt",
};

/** What next? The single next step as a button label and link, or null when everything is done. */
export function nextAction(j: Journey): { label: string; href: string } | null {
  const step = nextStep(j);
  return step ? { label: STEP_LABEL[step.task], href: step.href } : null;
}

/** The mission, in one line, always shown at the top of the guide. */
export const MISSION = "Find where the Old Greenhouse moved, and deliver its letter.";

export function missionStatus(j: Journey): string {
  if (isDone(j, "finished")) return "Delivered. The Old Greenhouse has its letter.";
  const clues = cluesFound(j).length;
  return `Clues found: ${clues} of 3. Carrier: ${j.carrier ? NAME[j.carrier] : "not yet"}.`;
}

/* ------------------------------------------------------------------ welcome */

/** First visit: the people on shift introduce themselves and the mission. */
export function welcome(lead: StaffId, hour: number): Line[] {
  const other = whoIsOn(hour).find((id) => id !== lead);
  const pod = partOfDay(hour);
  const hello = pod === "night" ? "Still up?" : `Good ${pod}!`;
  const intro: Record<StaffId, string> = {
    jayesh: `${hello} I'm Jayesh, the night postman. I can't see much, but my nose can read any address.`,
    tanuja: `${hello} Tanuja, early shift. I keep the register. Never sit down. Busy, busy.`,
    ashwini: `${hello} I'm Ashwini, I run Seeds & Parcels. Wipe your paws, please.`,
    veena: `${hello} Veena. I weigh things. I also nap, but not right now.`,
  };
  const lines: Line[] = [
    { who: lead, text: intro[lead] },
    { who: lead, text: "A letter for the Old Greenhouse keeps coming back. It moved, and nobody wrote down where." },
  ];
  if (other) {
    const aside: Record<StaffId, string> = {
      jayesh: "Somebody always knows. Usually it's written down somewhere.",
      tanuja: "Somebody always writes it down. Usually me.",
      ashwini: "Ask the right people and it'll turn up. Like seeds.",
      veena: "Three of us each know one line of the new address. Typical.",
    };
    lines.push({ who: other, text: aside[other] });
  }
  lines.push({ who: lead, text: "Will you help us find it? Three clues, one letter, one shift." });
  return lines;
}

/* ------------------------------------------------------------------ arrivals */

/** The one-line bubble when the visitor arrives on a page. */
export function arrive(page: PageId, lead: StaffId, j: Journey, hour: number): string {
  const owner = OWNER[page];
  const ownerAsleep = owner && owner !== lead && !whoIsOn(hour).includes(owner);
  if (ownerAsleep && owner) {
    return `${NAME[owner]}'s asleep until ${backAt(owner)}. ${deskNoteShort(owner)} I'll show you round.`;
  }
  switch (page) {
    case "home":
      if (isDone(j, "finished")) return "Welcome back, helper. The Old Greenhouse sends its thanks.";
      return j.welcomed ? "Back at the counter. Your letter's still waiting." : "Got a minute? I've a letter nobody can deliver.";
    case "gali":
      return isDone(j, "delivered") ? "Back in the gali. Knock about as much as you like." : "Walk the lane and knock: one of these houses takes your letter.";
    case "stamps":
      return isDone(j, "register") ? "My register! Every lost address, in pencil." : "My register! See the faint house? That's the Old Greenhouse. Tap it.";
    case "parcels":
      if (missingForFinale(j).length === 0 && !isDone(j, "finished")) return "You found it all! Hand the letter to the planter. Gently.";
      return isDone(j, "planted") ? "Your tomato's coming along. Don't overwater it." : "Plant the Old greenhouse tomato, then read its label when it sprouts.";
    case "rates":
      return isDone(j, "paid") ? "Stamped paid. I checked twice." : "A letter to a page that moved? Free, always. It still needs my stamp, though.";
    case "staff":
      return isDone(j, "carrier") ? `${j.carrier ? NAME[j.carrier] : "Someone"} is carrying your letter.` : "Someone on shift has to carry the letter. Ask whoever's awake.";
    case "credits":
      return isDone(j, "finished") ? "Your receipt. That was a good shift." : "This is the receipt counter. Finish the delivery and your shift appears here.";
  }
}

/* ------------------------------------------------------------------ desk notes */

/** A short version of the off-duty person's note, for bubbles. */
function deskNoteShort(id: StaffId): string {
  return { jayesh: "He left a note.", tanuja: "She left the register open.", ashwini: "She left a note by the planter.", veena: "She left a note by the balance." }[id];
}

/** The note an off-duty person leaves on their desk. Always helpful: a hint or the clue itself. */
export function deskNote(id: StaffId, j: Journey): string {
  switch (id) {
    case "jayesh":
      return isDone(j, "finished")
        ? "Delivered! Thank you, helper. Come back after dark. — J."
        : "Letter for the Old Greenhouse. Moved. Ask Tanuja, she writes every move down. — J.";
    case "tanuja":
      return isDone(j, "register") ? "Greenhouse: Gali No. 404. Already told you! Don't wake me. — T." : "Register's open. Tap the faint house. Don't wake me. — T.";
    case "ashwini":
      return isDone(j, "planted")
        ? "Your tomato is doing nicely. The label says where it grew up. — A."
        : "Plant the Old greenhouse tomato. Read the label when it sprouts. Water lightly! — A.";
    case "veena":
      return isDone(j, "paid") ? "Stamped paid. PIN on the chit. Do not post the gecko. — V." : "Letter's on the balance. Moved pages go free. Press “Stamp it paid”. No geckos. — V.";
  }
}

/* ------------------------------------------------------------------ progress */

/** Said once when a task is done. */
export function taskDone(task: TaskId, j: Journey): Line {
  const clues = cluesFound(j).length;
  switch (task) {
    case "signed":
      return { who: "jayesh", text: "Lovely. Walk the letter down the gali: knock until a house takes it." };
    case "delivered":
      return { who: "jayesh", text: "Delivered, thank you! The house gave a note back: “Moved. Ask Tanuja, she keeps the register.”" };
    case "register":
      return { who: "tanuja", text: `“Moved to Gali No. 404.” Same street! Clue ${clues} of 3. Ashwini will know which house. Go!` };
    case "planted":
      return { who: "ashwini", text: `The label says “grown at: the planter, Seeds & Parcels”. So the greenhouse is… my planter? Clue ${clues} of 3.` };
    case "paid":
      return { who: "veena", text: `Stamped. Here's your chit, and the PIN's on it: 404 007. Clue ${clues} of 3. Back to my nap.` };
    case "carrier":
      return { who: j.carrier ?? "jayesh", text: carrierLine(j.carrier ?? "jayesh") };
    case "finished":
      return { who: "jayesh", text: "That's the shift. Thank you, helper. Your receipt is waiting at the receipt counter." };
    case "secret":
      return { who: "tanuja", text: "Three knocks on an empty door? Nobody does that. Here, a secret stamp. Don't tell Veena." };
  }
}

/** What each person says when they agree to carry the letter. */
export function carrierLine(id: StaffId): string {
  return {
    jayesh: "Only me at this hour. Good thing I know the way in the dark.",
    tanuja: "Me? Easy. I'm quick. Back before you blink.",
    ashwini: "I'll carry it! It's going to my planter anyway.",
    veena: "Fine. I'll carry it. Slowly. With dignity.",
  }[id];
}

/** When the visitor taps an on-duty person's face. */
export function staffLine(id: StaffId, j: Journey): string {
  switch (id) {
    case "jayesh":
      return isDone(j, "delivered") ? "Ask Tanuja about the greenhouse. She writes every move down." : "Take your letter down the gali first. Knock on the doors.";
    case "tanuja":
      return isDone(j, "register") ? "Lane's Gali No. 404. Now ask Ashwini about the house. Quick!" : "Come to my register. Your mohalla. The faint house is the greenhouse.";
    case "ashwini":
      return isDone(j, "planted") ? "The planter is where it grew. Funny, that." : "Plant the greenhouse tomato. The label knows where it lives.";
    case "veena":
      return isDone(j, "paid") ? "PIN 404 007. I never forget a PIN. Or a gecko." : "Bring the letter to my balance. Free, but it still needs my stamp.";
  }
}

/** When the finale isn't ready yet: what's missing, kindly, with who to see. */
export function missingLine(missing: Missing[]): string {
  if (missing.length === 0) return "Everything's ready. Hand the letter to the planter.";
  const parts = missing.map((m) => (m === "carrier" ? "someone to carry it (see the staff rota)" : `the ${m === "pin" ? "PIN" : m} from ${NAME[CLUE_GIVER[m as ClueId]]}`));
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `Almost! We still need ${list}.`;
}

/** Visiting a later chapter early is fine, and it counts. */
export function aheadLine(page: PageId): string {
  return `You're ahead of me! You can do this now at ${PLACE[page].name}; it'll count.`;
}

/** A shift change while browsing. */
export function handover(from: StaffId, to: StaffId): Line {
  return { who: from, text: `That's ${backAt(to)}. ${NAME[to]} is in, I'm off to sleep. Be good.` };
}

/* ------------------------------------------------------------------ finale */

/** Everyone comes in for the finale, whatever the hour. */
export function finaleLines(j: Journey, hour: number): Line[] {
  const on = whoIsOn(hour);
  const yawn = (id: StaffId) => (on.includes(id) ? "" : " (yawning)");
  return [
    { who: "jayesh", text: `${NEW_ADDRESS}. Here we are.${yawn("jayesh")}` },
    { who: "ashwini", text: `It's been growing here the whole time.${yawn("ashwini")}` },
    { who: "veena", text: `Stamped paid${j.postage ? `, ${j.postage} annas` : ", free as always"}. I checked twice.${yawn("veena")}` },
    { who: "tanuja", text: `I'll write it in the register. Delivered, in pencil.${yawn("tanuja")}` },
    { who: j.carrier ?? "jayesh", text: "Thank you, helper. Your receipt's at the receipt counter." },
  ];
}

/** Side quest: knock three times on your letter's own empty door. */
export const SECRET_NOTE =
  "Knock, knock, knock… a moth-eaten note drops out of the letterbox: “Gone to the hills. Forward my post to anyone kind enough to knock three times. — the former tenant”";

/** The note the house gives back after the gali delivery: the hook into the story. */
export const GALI_NOTE = "“Moved. Ask Tanuja, she writes every move into the register.”";

export const REPLY_LETTER = "Thank you for finding me. I am small now, and green, and very happy here. Love, the Old Greenhouse.";

/** The address as found so far, with blanks for the missing lines. */
export function addressSoFar(j: Journey): { clue: ClueId; text: string | null }[] {
  return (["lane", "house", "pin"] as ClueId[]).map((c) => ({ clue: c, text: cluesFound(j).includes(c) ? CLUE_TEXT[c] : null }));
}

/** A readable name for where the visitor's own letter went. */
export function deliveredToName(j: Journey): string | null {
  return j.deliveredTo ? SECTION_BY_ID[j.deliveredTo].label : null;
}
