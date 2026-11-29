import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EXPRESS_FEE, MAX_TOLAS, formatAnnas, quote } from "../../lib/data/rates";
import { PACKETS, GROWTH_AT_MS, growthStage } from "../../lib/data/parcels";
import { STAFF, hoursUntilChange, onDuty } from "../../lib/data/staff";
import { SECTIONS, SECTION_BY_ID, firstSentence, isSectionId, pageMentions } from "../../lib/sections";
import { parseTown, serializeTown, upsertLost, addKnock, setDelivered, ghostsFor, knownIds, TOWN_LIMIT } from "../../lib/town-model";
import { rateLimit, resetLimits, createGate, clientKey } from "../../lib/limits";
import { parsePostcardRequest, safeText } from "../../lib/postcard";
import { PLANTER_SIZE, parseGarden, plant, serializeGarden } from "../../lib/garden";

describe("rates: the price board", () => {
  it("prices a parcel from the real list", () => {
    const q = quote([{ id: "postcard", qty: 2 }, { id: "inland-letter", qty: 1 }]);
    assert.equal(q.ok, true);
    assert.equal(q.tolas, 4);
    assert.equal(q.annas, 4);
    assert.equal(q.lines.length, 2);
  });

  it("adds the express fee only to parcels that cost something", () => {
    assert.equal(quote([{ id: "postcard", qty: 1 }], true).annas, 1 + EXPRESS_FEE);
    assert.equal(quote([{ id: "moved-letter", qty: 3 }], true).annas, 0);
    assert.equal(quote([{ id: "moved-letter", qty: 3 }], true).express, false);
  });

  it("refuses what the post office refuses, and what is too heavy", () => {
    const worm = quote([{ id: "live-gecko", qty: 1 }]);
    assert.equal(worm.ok, false);
    assert.match(worm.problems[0], /gecko|wriggles/i);
    const heavy = quote([{ id: "speed-parcel", qty: 3 }]);
    assert.equal(heavy.ok, false);
    assert.ok(heavy.tolas > MAX_TOLAS);
    assert.match(heavy.problems.join(" "), /too heavy/);
  });

  it("rejects unknown items and silly quantities instead of guessing", () => {
    assert.equal(quote([{ id: "nope", qty: 1 }]).ok, false);
    assert.equal(quote([{ id: "__proto__", qty: 1 }]).ok, false);
    assert.equal(quote([{ id: "toString", qty: 1 }]).ok, false);
    assert.equal(quote([{ id: "postcard", qty: -1 }]).ok, false);
    assert.equal(quote([{ id: "postcard", qty: 9999 }]).ok, false);
    assert.equal(quote([{ id: "postcard", qty: Number.NaN }]).ok, false);
    assert.equal(quote([]).annas, 0);
  });

  it("writes prices in rupees and annas", () => {
    assert.equal(formatAnnas(0), "free");
    assert.equal(formatAnnas(1), "1 anna");
    assert.equal(formatAnnas(5), "5 annas");
    assert.equal(formatAnnas(16), "1 rupee");
    assert.equal(formatAnnas(19), "1 rupee 3 annas");
  });
});

describe("parcels: the planter", () => {
  it("grows a plant by elapsed time, and never goes backwards or breaks", () => {
    assert.equal(growthStage(0), 0);
    assert.equal(growthStage(GROWTH_AT_MS[1]), 1);
    assert.equal(growthStage(GROWTH_AT_MS[2]), 2);
    assert.equal(growthStage(GROWTH_AT_MS[3]), 3);
    assert.equal(growthStage(-5), 0);
    assert.equal(growthStage(Number.NaN), 0);
    assert.equal(growthStage(1e15), 3);
  });
  it("has six packets with unique ids", () => {
    assert.equal(PACKETS.length, 6);
    assert.equal(new Set(PACKETS.map((p) => p.id)).size, 6);
  });
});

describe("staff: the rota", () => {
  it("handles shifts that run past midnight", () => {
    const jayesh = STAFF.find((s) => s.id === "jayesh")!;
    assert.equal(onDuty(jayesh, 23), true);
    assert.equal(onDuty(jayesh, 2), true);
    assert.equal(onDuty(jayesh, 6), false);
    assert.equal(onDuty(jayesh, 12), false);
    assert.equal(onDuty(jayesh, 18), true);
  });
  it("always has someone on duty, at every hour", () => {
    for (let h = 0; h < 24; h++) assert.ok(STAFF.some((p) => onDuty(p, h)), `nobody on at ${h}:00`);
  });
  it("says when a status next changes", () => {
    const v = STAFF.find((s) => s.id === "veena")!;
    assert.equal(hoursUntilChange(v, 20), 2);
    assert.equal(hoursUntilChange(v, 22), 16);
  });
  it("has three women and one man, as the team asked", () => {
    assert.deepEqual(STAFF.map((s) => s.name), ["Jayesh", "Tanuja", "Ashwini", "Veena"]);
  });
});

describe("sections: the real pages are the source of truth", () => {
  it("every page has the content the gali quotes", () => {
    for (const s of SECTIONS) {
      assert.ok(s.title && s.description && s.heading && s.intro, s.id);
      assert.ok(s.does.length >= 2, s.id);
      assert.ok(s.texts.length >= 1, s.id);
      assert.ok(firstSentence(s.intro).length > 10, s.id);
      assert.ok(s.description.length <= 200, `${s.id} description too long for a snippet`);
    }
    assert.equal(SECTIONS.length, 6);
  });
  it("validates ids against the real list, not the prototype chain", () => {
    assert.equal(isSectionId("parcels"), true);
    for (const bad of ["toString", "constructor", "__proto__", "nope", "", null, undefined, 3]) assert.equal(isSectionId(bad), false, String(bad));
    assert.equal(SECTION_BY_ID.parcels.href, "/parcels");
  });
  it("quotes what a page really says when a word matches", () => {
    assert.match(pageMentions(SECTION_BY_ID.parcels, "greenhouse") ?? "", /greenhouse/i);
    assert.equal(pageMentions(SECTION_BY_ID.rates, "greenhouse"), null);
    assert.equal(pageMentions(SECTION_BY_ID.parcels, "x"), null);
  });
});

describe("mohalla storage model", () => {
  it("round-trips, and treats corrupt or foreign data as an empty mohalla", () => {
    const e = upsertLost([], "/ghost", 5);
    assert.deepEqual(parseTown(serializeTown(e)), e);
    for (const bad of [null, "", "not json", "{}", '{"v":2,"e":[]}', '{"v":1,"e":"x"}', "[1,2]", '{"v":1,"e":[{"a":1}]}']) {
      assert.deepEqual(parseTown(bad), [], String(bad));
    }
  });
  it("drops invalid fields instead of trusting them", () => {
    const raw = JSON.stringify({ v: 1, e: [{ a: "/ok", t: 1, to: "toString", k: ["parcels", "__proto__", "parcels", 7] }, { a: "x".repeat(500), t: 1 }] });
    const parsed = parseTown(raw);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].to, undefined);
    assert.deepEqual(parsed[0].k, ["parcels"]);
  });
  it("moves a repeated address to the front and keeps its history", () => {
    let e = upsertLost([], "/a", 1);
    e = addKnock(e, "/a", "rates");
    e = setDelivered(e, "/a", "rates");
    e = upsertLost(e, "/b", 2);
    e = upsertLost(e, "/A", 3);
    assert.equal(e.length, 2);
    assert.equal(e[0].a, "/a");
    assert.deepEqual(e[0].k, ["rates"]);
    assert.equal(e[0].to, "rates");
    assert.equal(e[0].t, 1, "keeps the first time it was lost");
  });
  it("caps the mohalla at 24 addresses", () => {
    let e: ReturnType<typeof upsertLost> = [];
    for (let i = 0; i < 40; i++) e = upsertLost(e, `/page-${i}`, i);
    assert.equal(e.length, TOWN_LIMIT);
    assert.equal(e[0].a, "/page-39");
  });
  it("lists ghosts and known houses, never including the current address", () => {
    let e = upsertLost([], "/one", 1);
    e = addKnock(e, "/one", "staff");
    e = upsertLost(e, "/two", 2);
    assert.deepEqual(ghostsFor(e, "/two").map((x) => x.a), ["/one"]);
    assert.deepEqual([...knownIds(e)], ["staff"]);
  });
});

describe("limits", () => {
  it("allows a burst up to the limit, then says how long to wait", () => {
    resetLimits();
    for (let i = 0; i < 3; i++) assert.equal(rateLimit("a", 3, 1000, 0).ok, true);
    const blocked = rateLimit("a", 3, 1000, 100);
    assert.equal(blocked.ok, false);
    assert.ok(blocked.retryAfter >= 1);
    assert.equal(rateLimit("b", 3, 1000, 100).ok, true, "other clients are unaffected");
    assert.equal(rateLimit("a", 3, 1000, 1500).ok, true, "the window resets");
  });
  it("runs a limited number of jobs at once and reports busy instead of queueing", async () => {
    const gate = createGate(2);
    let release!: () => void;
    const hold = new Promise<void>((r) => (release = r));
    const a = gate.run(() => hold);
    const b = gate.run(() => hold);
    const c = await gate.run(async () => "x");
    assert.equal(c.busy, true);
    assert.equal(gate.active, 2);
    release();
    await Promise.all([a, b]);
    assert.equal(gate.active, 0);
    const d = await gate.run(async () => "ok");
    assert.deepEqual(d, { busy: false, value: "ok" });
  });
  it("frees the slot even when a job fails", async () => {
    const gate = createGate(1);
    await assert.rejects(gate.run(async () => { throw new Error("boom"); }));
    assert.equal(gate.active, 0);
  });
  it("reads the client address from forwarding headers", () => {
    assert.equal(clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 9.9.9.9" })), "1.2.3.4");
    assert.equal(clientKey(new Headers()), "anonymous");
  });
});

describe("postcard request validation", () => {
  const parse = (qs: string) => parsePostcardRequest(new URLSearchParams(qs));

  it("shows characters the fonts cannot draw as their escapes, and says so", () => {
    const t = safeText("/\u{1F400}ا");
    assert.equal(t.lossy, true);
    assert.equal(t.display, "/%F0%9F%90%80%D8%A7");
    assert.equal(safeText("/plain-path_1.html").lossy, false);
    assert.doesNotThrow(() => safeText("/\uD800"));
  });
  it("accepts a normal request and works out the recipient when none is given", () => {
    const r = parse("path=/letters/to-the-old-greenhouse&to=parcels");
    assert.equal(r.kind, "letter");
    const r2 = parse("path=/letters/to-the-old-greenhouse");
    assert.equal(r2.kind === "letter" && r2.to, "parcels");
  });
  it("rejects unknown recipients, including prototype keys", () => {
    for (const to of ["toString", "constructor", "__proto__", "hasOwnProperty", "nope", ""]) {
      const r = parse(`path=/x&to=${to}`);
      assert.equal(r.kind, "error", to);
      assert.equal(r.kind === "error" && r.status, 400, to);
    }
  });
  it("rejects a missing address", () => {
    assert.equal(parse("").kind, "error");
    assert.equal(parse("path=").kind, "error");
  });
  it("limits the mohalla postcard to twelve addresses and ignores junk", () => {
    const many = Array.from({ length: 30 }, (_, i) => `t=/p${i}`).join("&");
    const r = parse(many);
    assert.equal(r.kind === "mohalla" && r.addresses.length, 12);
    assert.equal(parse("t=").kind, "error");
  });
});

describe("planter model", () => {
  it("plants up to four, and says no after that", () => {
    let g: ReturnType<typeof parseGarden> = [];
    for (let i = 0; i < PLANTER_SIZE; i++) {
      const r = plant(g, "mogra", i);
      assert.equal(r.planted, true);
      g = r.plants;
    }
    const full = plant(g, "mogra", 99);
    assert.equal(full.planted, false);
    assert.equal(full.plants.length, PLANTER_SIZE);
  });
  it("refuses unknown packets, including prototype keys", () => {
    for (const id of ["nope", "toString", "__proto__", ""]) assert.equal(plant([], id, 1).planted, false, id);
  });
  it("round-trips, and treats corrupt or foreign data as an empty planter", () => {
    const g = plant([], "tulsi", 5).plants;
    assert.deepEqual(parseGarden(serializeGarden(g)), g);
    for (const bad of [null, "", "nope", "{}", '{"v":9,"p":[]}', '{"v":1,"p":"x"}', '{"v":1,"p":[{"p":"__proto__","t":1},{"p":"tulsi","t":"x"}]}']) {
      assert.deepEqual(parseGarden(bad), [], String(bad));
    }
  });
});

describe("format: hand-written dates and times", () => {
  it("writes a short date in local time", async () => {
    const { shortDate } = await import("../../lib/format");
    assert.equal(shortDate(new Date(2026, 10, 29, 18, 5).getTime()), "29 Nov 2026");
    assert.equal(shortDate(new Date(2027, 0, 3).getTime()), "3 Jan 2027");
  });
  it("writes a 24-hour clock with leading zeros", async () => {
    const { clockTime } = await import("../../lib/format");
    assert.equal(clockTime(new Date(2026, 10, 29, 7, 5)), "07:05");
    assert.equal(clockTime(new Date(2026, 10, 29, 23, 40)), "23:40");
  });
});
