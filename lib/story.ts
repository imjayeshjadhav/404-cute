import {
  CLUE_GIVER,
  CLUE_ORDER,
  CLUE_PLACE,
  CLUE_TEXT,
  NEW_ADDRESS,
  PIN_TOLAS,
  cluesFound,
  isDone,
  nextStep,
  type ClueId,
  type Journey,
  type PageId,
  type StaffId,
  type TaskId,
} from "./journey-model";
import { OWNER, backAt, whoIsOn } from "./shift";
import { SECTION_BY_ID } from "./sections";

/**
 * Everything the four staff say, as pure functions of (page, who is on shift,
 * journey). Plain, short English: a visitor must always know where they are,
 * what they can do, and what to do next. At most two sentences a line.
 *
 *   Jayesh  (mole, nights)    the storyteller and dead letter desk: kind, fussy postal talk
 *   Tanuja  (shrew, early)    keeps the register; quick, short bursts; sets the lane riddle
 *   Ashwini (hedgehog, day)   Seeds & Parcels; warm, prickly about labels; grows the house clue
 *   Veena   (toad, late)      Postal Rates; precise, dry jokes; the seven-tola PIN puzzle
 */

export interface Line {
  who: StaffId;
  text: string;
  /** Said by someone asleep: shown as a note left on their desk. */
  note?: boolean;
}

export const NAME: Record<StaffId, string> = { jayesh: "Jayesh", tanuja: "Tanuja", ashwini: "Ashwini", veena: "Veena" };
export const JOB: Record<StaffId, string> = {
  jayesh: "the night-shift dakiya",
  tanuja: "the early-shift clerk",
  ashwini: "the day-shift seed keeper",
  veena: "the late-shift weigher",
};

/** Where am I? One name per place, used everywhere, and one plain sentence. */
export const PLACE: Record<PageId, { name: string; where: string }> = {
  home: { name: "The front counter", where: "The front desk of Chhota Dak Ghar, the little post office. Letters get addressed here." },
  gali: { name: "The dead letter desk", where: "This page doesn't exist, so the address became a lane of houses. Each house is a real page of this site." },
  stamps: { name: "Your Mohalla", where: "Tanuja's register of every address that got lost here, drawn as your own little neighbourhood." },
  parcels: { name: "Seeds & Parcels", where: "Ashwini's shelf of seed packets and a planter. Plant a seed and it grows in real time." },
  rates: { name: "Postal Rates", where: "Veena's brass balance: put things on it and the board works out the weight and the price." },
  staff: { name: "Meet the Staff", where: "Who works here, and who is awake right now by your own clock." },
  credits: { name: "Credits", where: "A receipt of your shift, then who made this site and with what." },
};

export interface Action {
  label: string;
  /** Element id (or data-target) on the page that "Show me" scrolls to. */
  target: string;
}

/** What can I do here? One to three plain actions for each page, given the journey. */
export function canDo(page: PageId, j: Journey, greenhouseStreet = false): Action[] {
  switch (page) {
    case "home":
      return isDone(j, "delivered") && !isDone(j, "finished")
        ? [{ label: "Write the Old Greenhouse's new address on the envelope", target: "envelope" }]
        : [
            { label: "Take the Old Greenhouse's letter down the gali", target: "prologue" },
            { label: "Type any address to see its lane of houses", target: "street-preview" },
          ];
    case "gali":
      if (greenhouseStreet) return [{ label: "Walk to the lit greenhouse at the end of the lane and hand the letter over", target: "gali-dock" }];
      return [
        { label: "Walk along the lane with the arrow buttons (or the ← → keys)", target: "gali-dock" },
        { label: "Knock on a door to learn which page lives there", target: "gali-dock" },
        { label: "Hand your letter to the house it belongs to", target: "gali-dock" },
      ];
    case "stamps":
      return isDone(j, "lane")
        ? [{ label: "Look through every address you have lost", target: "register" }]
        : [{ label: "Solve Tanuja's riddle: which lane smells sweet after dark?", target: "register" }];
    case "parcels":
      return isDone(j, "house")
        ? [{ label: "Look after your plants", target: "planter-title" }]
        : [
            { label: "Pick the “Old greenhouse tomato” packet and plant it", target: "shelf-title" },
            { label: "When it sprouts, read its label", target: "planter-title" },
          ];
    case "rates":
      return isDone(j, "pin")
        ? [{ label: "Weigh anything you like", target: "board-title" }]
        : [
            { label: `Make the balance read exactly ${PIN_TOLAS} tolas`, target: "board-title" },
            { label: "Then ask Veena to read the PIN", target: "read-pin" },
          ];
    case "staff":
      return [{ label: "See who is awake right now, by your clock", target: "rota-title" }];
    case "credits":
      return [{ label: "Read your shift receipt", target: "shift-title" }];
  }
}

const STEP_LABEL: Record<string, string> = {
  delivered: "Take the Old Greenhouse's letter down the gali",
  lane: "Ask Tanuja for the lane, at Your Mohalla",
  house: "Ask Ashwini for the house number, at Seeds & Parcels",
  pin: "Ask Veena for the PIN, at Postal Rates",
  addressed: "Write the new address on the envelope",
  finished: "Deliver the letter in Chameli Gali",
  receipt: "Collect your shift receipt",
};

/** What next? The single next step, or null when everything is done. */
export function nextAction(j: Journey): { label: string; href: string; task: string } | null {
  const step = nextStep(j);
  return step ? { label: STEP_LABEL[step.task], href: step.href, task: step.task } : null;
}

export const MISSION = "Find the Old Greenhouse's new address, and deliver its letter.";

export function missionStatus(j: Journey): string {
  if (isDone(j, "finished")) return "Delivered. The Old Greenhouse has its letter.";
  if (!isDone(j, "delivered")) return "Start by taking its letter down the gali.";
  return `Lines of the new address found: ${cluesFound(j).length} of 3.`;
}

/* ------------------------------------------------------------------ voices */

/** How each person introduces themselves in the gali (only the person on shift speaks there). */
export function intro(id: StaffId): string {
  return `I'm ${NAME[id]}, ${JOB[id]}.`;
}

/** First visit to the counter: one line from whoever is on shift. */
export function welcome(lead: StaffId): string {
  return {
    jayesh: "Namaste! I've a letter for the Old Greenhouse, but it moved and left no address. Will you help me find it?",
    tanuja: "Hi! Quick one: a letter for the Old Greenhouse, it moved, no address. Help us find it?",
    ashwini: "Hello! A letter for the Old Greenhouse keeps coming back. It moved. Will you help us find where?",
    veena: "Evening. A letter for the Old Greenhouse, address unknown. Help us find it, and I'll stop sighing.",
  }[lead];
}

/** The one-line bubble when the visitor arrives on a page. */
export function arrive(page: PageId, lead: StaffId, j: Journey, hour: number): string {
  const owner = OWNER[page];
  if (owner && owner !== lead && !whoIsOn(hour).includes(owner)) {
    return `${NAME[owner]}'s asleep until ${backAt(owner)}, but left a note for you. Have a look.`;
  }
  switch (page) {
    case "home":
      if (isDone(j, "finished")) return "Welcome back, helper. The Old Greenhouse sends its love.";
      if (isDone(j, "delivered")) return cluesFound(j).length === 3 ? "You've got all three lines. Write them on the envelope!" : "Back at the counter. The envelope's waiting for its new address.";
      return "Got a minute? I've a letter nobody can deliver.";
    case "gali":
      return "Walk the lane and knock: the houses here are the real pages of this site.";
    case "stamps":
      return isDone(j, "lane") ? "My register. Every lost address, in pencil." : "My register! The greenhouse entry is smudged. Solve my riddle and you'll have the lane.";
    case "parcels":
      return isDone(j, "house") ? "Your tomato's doing nicely. Don't overwater it." : "Plant the Old greenhouse tomato. When it sprouts, read the label.";
    case "rates":
      return isDone(j, "pin") ? "PIN 404 007. I never forget a PIN." : `Make my balance read exactly ${PIN_TOLAS} tolas, nothing that wriggles, and I'll read you the PIN.`;
    case "staff":
      return "Whoever's awake by your clock is the one who'll help you today.";
    case "credits":
      return isDone(j, "finished") ? "Your receipt. That was a good shift." : "Finish the delivery and your shift appears here.";
  }
}

/** The note an asleep person leaves on their desk. Always helpful: a hint, a riddle or the clue itself. */
export function deskNote(id: StaffId, j: Journey): string {
  switch (id) {
    case "jayesh":
      return isDone(j, "finished")
        ? "Delivered! Thank you, helper. Come back after dark. — J."
        : "Old Greenhouse letter: it moved. Ask the others for the lane, house and PIN, then write it on the envelope. — J.";
    case "tanuja":
      return isDone(j, "lane") ? "Chameli Gali. Already told you! Don't wake me. — T." : "Riddle for the lane: it smells sweet after dark. Pick it in my register. Don't wake me. — T.";
    case "ashwini":
      return isDone(j, "house") ? "No. 12, it says on the label. Water lightly! — A." : "Plant the Old greenhouse tomato. The label knows the house number. Water lightly! — A.";
    case "veena":
      return isDone(j, "pin") ? "PIN 404 007. Do not post the gecko. — V." : `Balance must read exactly ${PIN_TOLAS} tolas, nothing that wriggles. Then press “Read the PIN”. — V.`;
  }
}

/** Said once when a task is done. */
export function taskDone(task: TaskId, j: Journey): Line {
  const n = cluesFound(j).length;
  switch (task) {
    case "delivered":
      return { who: "ashwini", text: "Not for me. It's for the Old Greenhouse, and it moved with no forwarding address. Ask Tanuja at Your Mohalla." };
    case "lane":
      return { who: "tanuja", text: `Chameli! Jasmine, sweet after dark. That's the lane: ${n} of 3. Ashwini has the house number.` };
    case "house":
      return { who: "ashwini", text: `The label says “grown at No. 12”. That's the house: ${n} of 3. Veena has the PIN.` };
    case "pin":
      return { who: "veena", text: `Seven tolas exactly. The PIN is 404 007: ${n} of 3. Now write it all on the envelope.` };
    case "addressed":
      return { who: "jayesh", text: "Chameli Gali, No. 12. Let's walk it." };
    case "finished":
      return { who: "jayesh", text: "Delivered home. Thank you, helper. Your receipt is on the Credits page." };
    case "secret":
      return { who: "tanuja", text: "Three knocks on an empty door? Nobody does that. Here, a secret stamp." };
  }
}

/* ------------------------------------------------------------------ chapter content */

/** Chapter 1: what comes back after the first delivery of the Old Greenhouse's letter. */
export const HANDBACK = {
  who: "ashwini" as StaffId,
  text: "Not for me, it's for the Old Greenhouse. It moved, and left no forwarding address. Tanuja writes every move in her register at Your Mohalla. Ask her.",
};

/** Chapter 2: Tanuja's riddle and the three lanes in her register. */
export const LANE_RIDDLE = "The greenhouse moved to the lane that smells sweet after dark.";
export const LANES: { id: string; name: string; note: string; right: boolean; reply: string }[] = [
  { id: "neem", name: "Neem Gali", note: "bitter leaves, cool shade", right: false, reply: "Neem? Bitter leaves, good shade, no smell at night. Sniff again." },
  { id: "chameli", name: "Chameli Gali", note: "climbing flowers, white petals", right: true, reply: "Chameli! Jasmine opens after dark and the whole lane smells of it." },
  { id: "imli", name: "Imli Gali", note: "sour pods, noisy parrots", right: false, reply: "Imli? Sour pods and parrots. Sweet? Never. Sniff again." },
];

/** Chapter 3: the tomato's label. */
export const TOMATO_LABEL = "grown at No. 12";

/** The envelope: what to say about a wrong or empty line, kindly, naming who knows it. */
export function addressHint(clue: ClueId, j: Journey): string {
  const giver = NAME[CLUE_GIVER[clue]];
  const where = CLUE_PLACE[clue].name;
  if (isDone(j, clue)) return `Check your notes: it's ${CLUE_TEXT[clue]}.`;
  return `${giver} knows this one, at ${where}.`;
}

/** Chapter 5: the greenhouse gali. */
export const GREENHOUSE = {
  name: "The Old Greenhouse",
  knock: "No. 12, Chameli Gali. Somebody is humming in there, and it smells of tomatoes.",
  peek: "Through the letterbox: rows of happy tomato plants, a watering can, and an empty chair waiting for its post.",
  nudge: "This letter isn't for this house. It's for the lit greenhouse at the end of Chameli Gali.",
};

/** Everyone comes to the delivery. Whoever is on shift speaks; whoever is asleep has left a note. */
export function finaleLines(hour: number): Line[] {
  const on = whoIsOn(hour);
  const say = (who: StaffId, awake: string, asleep: string): Line => (on.includes(who) ? { who, text: awake } : { who, text: asleep, note: true });
  return [
    say("tanuja", "Chameli Gali. I'll write it in the register. Delivered, in pencil.", "Lane was right. Write it in the register for me? — T."),
    say("ashwini", "It grew a tomato for us. Of course it's happy here.", "Told you the label knew. Water it! — A."),
    say("veena", "Seven tolas, PIN 404 007, postage free. I checked twice.", "Postage free. PIN correct. Back to sleep. — V."),
    say("jayesh", "Delivered home. Thank you, helper. That's the shift.", "Delivered? Wake me with the good news. — J."),
  ];
}

export const REPLY_LETTER = "Thank you for finding me. I am small now, and green, and very happy in Chameli Gali. Love, the Old Greenhouse.";

/** Side quest: knock three times on your letter's own empty door. */
export const SECRET_NOTE =
  "Knock, knock, knock… a moth-eaten note drops out of the letterbox: “Gone to the hills. Forward my post to anyone kind enough to knock three times. — the former tenant”";

/** The address so far, with blanks for the lines not yet found. */
export function addressSoFar(j: Journey): { clue: ClueId; label: string; text: string | null }[] {
  const label: Record<ClueId, string> = { lane: "Lane", house: "House", pin: "PIN" };
  return CLUE_ORDER.map((c) => ({ clue: c, label: label[c], text: cluesFound(j).includes(c) ? CLUE_TEXT[c] : null }));
}

export function deliveredToName(j: Journey): string | null {
  return j.deliveredTo ? SECTION_BY_ID[j.deliveredTo].label : null;
}

export { NEW_ADDRESS };
