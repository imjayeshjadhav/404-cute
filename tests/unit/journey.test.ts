import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_JOURNEY,
  GREENHOUSE_PATH,
  PAGES,
  SPROUT_MS,
  STAFF_IDS,
  checkAddress,
  complete,
  cluesFound,
  hasStarted,
  isGreenhouseAddress,
  isStoryLetter,
  markSeen,
  missingClues,
  nextStep,
  pageFromPath,
  parseJourney,
  progress,
  serializeJourney,
  setQuiet,
  stampsFor,
  withFacts,
  type Journey,
  type TaskId,
} from "../../lib/journey-model";
import { backAt, leadGuide, whoIsOn } from "../../lib/shift";
import { LANES, addressHint, arrive, canDo, deskNote, finaleLines, intro, missionStatus, nextAction, taskDone, welcome } from "../../lib/story";
import { buildStreet } from "../../lib/street/plan";

const T = 1_780_000_000_000;
const doAll = (tasks: TaskId[], j: Journey = EMPTY_JOURNEY) => tasks.reduce((acc, t, i) => complete(acc, t, T + i), j);

describe("journey: storage", () => {
  it("round-trips", () => {
    const j = setQuiet(markSeen(doAll(["delivered", "lane"]), "stamps", T), true);
    assert.deepEqual(parseJourney(serializeJourney(j)), j);
  });

  it("treats missing, corrupt, old-version or hostile data as a fresh journey", () => {
    for (const raw of [null, "", "{", "[]", "null", '{"v":1,"done":{"delivered":5}}', '"text"']) assert.deepEqual(parseJourney(raw), EMPTY_JOURNEY);
  });

  it("drops unknown tasks, pages and bad times", () => {
    const j = parseJourney(JSON.stringify({ v: 2, done: { delivered: T, hacked: T, pin: "soon", lane: -5 }, seen: { stamps: T, admin: T }, deliveredTo: "toString", quiet: "yes" }));
    assert.deepEqual(j.done, { delivered: T });
    assert.deepEqual(j.seen, { stamps: T });
    assert.equal(j.deliveredTo, undefined);
    assert.equal(j.quiet, false);
  });

  it("keeps the first time a task was done", () => {
    assert.equal(complete(complete(EMPTY_JOURNEY, "pin", T), "pin", T + 999).done.pin, T);
  });
});

describe("journey: the story's logic", () => {
  it("only the demo letter starts the story, and only the new address is the greenhouse", () => {
    assert.equal(isStoryLetter("/letters/to-the-old-greenhouse/"), true);
    assert.equal(isStoryLetter("/wp-admin"), false);
    assert.equal(isGreenhouseAddress("/Chameli-Gali/12/404007/"), true);
    assert.equal(isGreenhouseAddress("/chameli-gali/13/404007"), false);
    assert.equal(pageFromPath(GREENHOUSE_PATH), "gali");
  });

  it("the new address is a 404 of its own: a gali built from what the visitor wrote", () => {
    const plan = buildStreet(GREENHOUSE_PATH);
    assert.equal(plan.greenhouse, true);
    assert.ok(plan.houses.some((h) => h.type === "lot" && h.lot?.letterDoor && h.lot.greenhouse));
    assert.equal(buildStreet("/letters/to-the-old-greenhouse").greenhouse, false);
  });

  it("the first delivery reveals only that it moved, never where", () => {
    const back = taskDone("delivered", EMPTY_JOURNEY).text;
    assert.match(back, /moved/);
    assert.doesNotMatch(back, /Chameli|No\. 12|404 007/);
  });

  it("counts a delivery already made, and the tomato only once it has sprouted", () => {
    const j = withFacts(EMPTY_JOURNEY, { delivery: { t: T, to: "parcels" }, tomatoPlantedAt: T, now: T + SPROUT_MS - 1 });
    assert.equal(j.done.delivered, T);
    assert.equal(j.done.house, undefined);
    assert.equal(withFacts(EMPTY_JOURNEY, { tomatoPlantedAt: T, now: T + SPROUT_MS }).done.house, T + SPROUT_MS);
  });

  it("walks the story in order, ending at the receipt", () => {
    const order: string[] = [];
    let j = EMPTY_JOURNEY;
    for (let i = 0; i < 9; i++) {
      const s = nextStep(j);
      if (!s) break;
      order.push(`${s.task}@${s.href}`);
      j = s.task === "receipt" ? markSeen(j, "credits", T + 100) : doAll([s.task as TaskId], j);
    }
    assert.deepEqual(order, [
      "delivered@/letters/to-the-old-greenhouse",
      "lane@/stamps",
      "house@/parcels",
      "pin@/rates",
      "addressed@/#envelope",
      `finished@${GREENHOUSE_PATH}`,
      "receipt@/credits",
    ]);
    assert.equal(nextStep(j), null);
  });

  it("lets clues be found in any order", () => {
    const j = doAll(["pin", "lane"]);
    assert.deepEqual(cluesFound(j), ["lane", "pin"]);
    assert.deepEqual(missingClues(j), ["house"]);
  });

  it("inks stamps in story order and hides the secret until found", () => {
    assert.deepEqual(
      stampsFor(doAll(["delivered", "pin"])).map((s) => s.inked),
      [true, false, false, true, false],
    );
    assert.equal(stampsFor(doAll(["secret"])).at(-1)?.task, "secret");
    assert.deepEqual(progress(doAll(["delivered"])), { done: 1, total: 5 });
    assert.equal(hasStarted(doAll(["secret"])), false);
  });
});

describe("the envelope: forgiving about how, strict about what", () => {
  it("accepts the address however it is written", () => {
    for (const [l, h, p] of [
      ["Chameli Gali", "No. 12", "404 007"],
      ["chameli", "12", "404007"],
      ["CHAMELI GALI", "no.12", "404-007"],
    ]) assert.equal(checkAddress(l, h, p).ok, true, `${l} ${h} ${p}`);
  });

  it("says which line is wrong", () => {
    assert.deepEqual(checkAddress("Neem Gali", "12", "404007"), { lane: false, house: true, pin: true, ok: false });
    assert.deepEqual(checkAddress("Chameli", "21", "404 070"), { lane: true, house: false, pin: false, ok: false });
    assert.equal(checkAddress("", "", "").ok, false);
  });

  it("hints name who knows a missing line, and confirm a found one", () => {
    assert.equal(addressHint("lane", EMPTY_JOURNEY), "Tanuja knows this one, at Your Mohalla.");
    assert.equal(addressHint("pin", doAll(["pin"])), "Check your notes: it's PIN 404 007.");
  });

  it("the riddle has exactly one right lane, and kind replies for the others", () => {
    assert.deepEqual(LANES.filter((l) => l.right).map((l) => l.name), ["Chameli Gali"]);
    for (const l of LANES.filter((x) => !x.right)) assert.doesNotMatch(l.reply, /wrong|error|fail/i);
  });
});

describe("shift: who guides you depends on the hour", () => {
  it("always has someone on duty, and the right people", () => {
    assert.deepEqual(whoIsOn(8), ["tanuja"]);
    assert.deepEqual(whoIsOn(12).sort(), ["ashwini", "tanuja"]);
    assert.deepEqual(whoIsOn(20).sort(), ["jayesh", "veena"]);
    assert.deepEqual(whoIsOn(2), ["jayesh"]);
    for (let h = 0; h < 24; h += 0.5) assert.ok(whoIsOn(h).length >= 1);
  });

  it("the page owner leads when on duty, otherwise the freshest person on shift", () => {
    assert.equal(leadGuide("rates", 15), "veena");
    assert.equal(leadGuide("rates", 9), "tanuja");
    assert.equal(leadGuide("gali", 23), "jayesh");
    assert.equal(leadGuide("gali", 9), "tanuja");
    assert.equal(backAt("jayesh"), "18:00");
  });

  it("whoever walks the gali introduces themselves truthfully", () => {
    assert.equal(intro("tanuja"), "I'm Tanuja, the early-shift clerk.");
    assert.equal(intro("jayesh"), "I'm Jayesh, the night-shift dakiya.");
  });
});

describe("story: every place, person and hour has something kind and short to say", () => {
  const states = [EMPTY_JOURNEY, doAll(["delivered", "lane"]), doAll(["delivered", "lane", "house", "pin", "addressed"]), doAll(["delivered", "lane", "house", "pin", "addressed", "finished"])];
  const short = (s: string) => assert.ok(s.length > 0 && s.length <= 160, `too long (${s.length}): ${s}`);

  it("arrivals, actions and notes exist for every page, lead, hour and stage", () => {
    for (const page of PAGES)
      for (let h = 0; h < 24; h += 2)
        for (const j of states) {
          short(arrive(page, leadGuide(page, h), j, h));
          assert.ok(canDo(page, j).length >= 1);
        }
    for (const id of STAFF_IDS) for (const j of states) short(deskNote(id, j));
    for (const id of STAFF_IDS) short(welcome(id));
    for (const t of ["delivered", "lane", "house", "pin", "addressed", "finished", "secret"] as TaskId[]) short(taskDone(t, states[1]).text);
  });

  it("an off-duty page owner is asleep and has left a note", () => {
    assert.match(arrive("rates", leadGuide("rates", 9), EMPTY_JOURNEY, 9), /Veena's asleep until 14:00/);
  });

  it("all four are in the finale: awake ones speak, asleep ones leave a note", () => {
    const at3 = finaleLines(3);
    assert.deepEqual(at3.map((l) => l.who).sort(), ["ashwini", "jayesh", "tanuja", "veena"]);
    assert.deepEqual(at3.filter((l) => !l.note).map((l) => l.who), ["jayesh"]);
    assert.deepEqual(finaleLines(12).filter((l) => !l.note).map((l) => l.who).sort(), ["ashwini", "tanuja"]);
  });

  it("the guide always has a mission status and a next step until the end", () => {
    assert.match(missionStatus(EMPTY_JOURNEY), /Start by taking its letter/);
    assert.equal(nextAction(EMPTY_JOURNEY)?.href, "/letters/to-the-old-greenhouse");
    assert.equal(nextAction(markSeen(states[3], "credits", T + 1000)), null);
  });
});
