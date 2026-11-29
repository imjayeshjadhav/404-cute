import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_JOURNEY,
  PAGES,
  SPROUT_MS,
  STAFF_IDS,
  complete,
  cluesFound,
  hasStarted,
  markSeen,
  missingForFinale,
  nextStep,
  parseJourney,
  progress,
  serializeJourney,
  setQuiet,
  stampsFor,
  withFacts,
  type Journey,
  type TaskId,
} from "../../lib/journey-model";
import { backAt, leadGuide, partner, whoIsOn } from "../../lib/shift";
import {
  arrive,
  canDo,
  carrierLine,
  deskNote,
  finaleLines,
  missingLine,
  missionStatus,
  nextAction,
  staffLine,
  taskDone,
  welcome,
} from "../../lib/story";

const T = 1_780_000_000_000;
const doAll = (tasks: TaskId[], j: Journey = EMPTY_JOURNEY) => tasks.reduce((acc, t, i) => complete(acc, t, T + i, t === "carrier" ? { carrier: "veena" } : {}), j);

describe("journey: storage", () => {
  it("round-trips", () => {
    const j = setQuiet(markSeen(doAll(["delivered", "register"]), "stamps", T), true);
    assert.deepEqual(parseJourney(serializeJourney(j)), j);
  });

  it("treats missing, corrupt, foreign or hostile data as a fresh journey", () => {
    for (const raw of [null, "", "{", "[]", "null", '{"v":2,"done":{}}', '"text"']) assert.deepEqual(parseJourney(raw), EMPTY_JOURNEY);
  });

  it("drops unknown tasks, pages, carriers and bad times", () => {
    const j = parseJourney(
      JSON.stringify({ v: 1, done: { delivered: T, hacked: T, paid: "soon", register: -5 }, seen: { stamps: T, admin: T }, carrier: "boss", deliveredTo: "toString", postage: 1e9, quiet: "yes" }),
    );
    assert.deepEqual(j.done, { delivered: T });
    assert.deepEqual(j.seen, { stamps: T });
    assert.equal(j.carrier, undefined);
    assert.equal(j.deliveredTo, undefined);
    assert.equal(j.postage, undefined);
    assert.equal(j.quiet, false);
  });

  it("keeps the first time a task was done", () => {
    const a = complete(EMPTY_JOURNEY, "paid", T, { postage: 1 });
    const b = complete(a, "paid", T + 999, { postage: 5 });
    assert.equal(b.done.paid, T);
    assert.equal(b.postage, 1);
  });
});

describe("journey: facts from the rest of the site", () => {
  it("counts a letter already delivered in the gali", () => {
    const j = withFacts(EMPTY_JOURNEY, { delivery: { t: T, to: "parcels" }, now: T });
    assert.equal(j.done.delivered, T);
    assert.equal(j.deliveredTo, "parcels");
  });

  it("gives the house clue only once the tomato has sprouted", () => {
    assert.equal(withFacts(EMPTY_JOURNEY, { tomatoPlantedAt: T, now: T + SPROUT_MS - 1 }).done.planted, undefined);
    assert.equal(withFacts(EMPTY_JOURNEY, { tomatoPlantedAt: T, now: T + SPROUT_MS }).done.planted, T + SPROUT_MS);
  });
});

describe("journey: order, clues and the finale", () => {
  it("starts with the gali and walks the story in order", () => {
    const order: string[] = [];
    let j = EMPTY_JOURNEY;
    for (let i = 0; i < 8; i++) {
      const s = nextStep(j);
      if (!s) break;
      order.push(s.task);
      j = s.task === "receipt" ? markSeen(j, "credits", T + 100) : doAll([s.task as TaskId], j);
    }
    assert.deepEqual(order, ["delivered", "register", "planted", "paid", "carrier", "finished", "receipt"]);
    assert.equal(nextStep(j), null);
  });

  it("lets clues be found in any order", () => {
    const j = doAll(["paid", "register"]);
    assert.deepEqual(cluesFound(j), ["lane", "pin"]);
    assert.deepEqual(missingForFinale(j), ["house", "carrier"]);
  });

  it("is ready for the finale only with three clues and a carrier", () => {
    assert.deepEqual(missingForFinale(doAll(["register", "planted", "paid"])), ["carrier"]);
    assert.deepEqual(missingForFinale(doAll(["register", "planted", "paid", "carrier"])), []);
  });

  it("inks stamps in story order and hides the secret until found", () => {
    const j = doAll(["delivered", "paid"]);
    assert.deepEqual(
      stampsFor(j).map((s) => s.inked),
      [true, false, false, true, false, false],
    );
    assert.equal(stampsFor(doAll(["secret"])).at(-1)?.task, "secret");
    assert.deepEqual(progress(j), { done: 2, total: 6 });
    assert.equal(hasStarted(EMPTY_JOURNEY), false);
  });
});

describe("shift: who guides you depends on the hour", () => {
  it("always has someone on duty, and the right people", () => {
    assert.deepEqual(whoIsOn(8), ["tanuja"]);
    assert.deepEqual(whoIsOn(12).sort(), ["ashwini", "tanuja"]);
    assert.deepEqual(whoIsOn(15).sort(), ["ashwini", "veena"]);
    assert.deepEqual(whoIsOn(20).sort(), ["jayesh", "veena"]);
    assert.deepEqual(whoIsOn(2), ["jayesh"]);
    for (let h = 0; h < 24; h += 0.5) assert.ok(whoIsOn(h).length >= 1, `nobody at ${h}`);
  });

  it("the page owner leads when on duty, otherwise the freshest person on shift", () => {
    assert.equal(leadGuide("rates", 15), "veena");
    assert.equal(leadGuide("rates", 9), "tanuja");
    assert.equal(leadGuide("parcels", 12), "ashwini");
    assert.equal(leadGuide("staff", 12), "ashwini"); // clocked on at 10, after Tanuja's 6
    assert.equal(leadGuide("home", 23), "jayesh");
    assert.equal(leadGuide("home", 8), "tanuja");
    assert.equal(partner("veena", 20), "jayesh");
    assert.equal(partner("jayesh", 2), null);
    assert.equal(backAt("jayesh"), "18:00");
  });
});

describe("story: every place, person and hour has something kind and short to say", () => {
  const states: Journey[] = [
    EMPTY_JOURNEY,
    doAll(["delivered", "register"]),
    doAll(["delivered", "register", "planted", "paid", "carrier"]),
    doAll(["delivered", "register", "planted", "paid", "carrier", "finished"]),
  ];
  const short = (s: string) => assert.ok(s.length > 0 && s.length <= 160, `too long (${s.length}): ${s}`);

  it("arrival lines exist for every page, lead, hour and stage", () => {
    for (const page of PAGES)
      for (let h = 0; h < 24; h += 2)
        for (const j of states) {
          const lead = leadGuide(page, h);
          short(arrive(page, lead, j, h));
          assert.ok(canDo(page, j).length >= 1);
        }
  });

  it("an off-duty owner is asleep and has left a note", () => {
    const line = arrive("rates", leadGuide("rates", 9), EMPTY_JOURNEY, 9);
    assert.match(line, /Veena's asleep until 14:00/);
  });

  it("welcomes, desk notes, staff lines and carrier lines are short", () => {
    for (let h = 0; h < 24; h++) for (const l of welcome(leadGuide("home", h), h)) short(l.text);
    for (const id of STAFF_IDS) for (const j of states) [deskNote(id, j), staffLine(id, j), carrierLine(id)].forEach(short);
    for (const t of ["signed", "delivered", "register", "planted", "paid", "carrier", "finished", "secret"] as TaskId[]) short(taskDone(t, states[2]).text);
  });

  it("says what's missing without blame", () => {
    assert.equal(missingLine(["pin"]), "Almost! We still need the PIN from Veena.");
    assert.match(missingLine(["lane", "carrier"]), /the lane from Tanuja and someone to carry it/);
    assert.doesNotMatch(missingLine(["house", "pin", "carrier"]), /wrong|error|fail/i);
  });

  it("brings all four staff into the finale, whatever the hour", () => {
    const who = new Set(finaleLines(states[2], 3).map((l) => l.who));
    assert.deepEqual([...who].sort(), ["ashwini", "jayesh", "tanuja", "veena"]);
    assert.match(finaleLines(states[2], 3).find((l) => l.who === "veena")!.text, /yawning/);
  });

  it("the guide always shows the mission status and a next step until the end", () => {
    assert.match(missionStatus(EMPTY_JOURNEY), /Clues found: 0 of 3/);
    assert.deepEqual(nextAction(EMPTY_JOURNEY), { label: "Hand a letter over in the gali", href: "/letters/to-the-old-greenhouse" });
    assert.equal(nextAction(markSeen(states[3], "credits", T + 1000)), null);
  });
});
