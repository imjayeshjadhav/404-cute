import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildStreet, describePlan, doorsBetween, withGhosts } from "../../lib/street/plan";
import { classifySegments, extensionOf, patternKinds, splitPath } from "../../lib/street/kinds";
import { SECTIONS } from "../../lib/sections";
import type { TownEntry } from "../../lib/town-model";

const ids = (path: string) => buildStreet(path).houses.map((h) => h.id);

describe("street engine: layout", () => {
  it("lays the demo address out as two vacant plots, the last being the letter's door", () => {
    const p = buildStreet("/letters/to-the-old-greenhouse");
    const lots = p.houses.filter((h) => h.type === "lot");
    assert.equal(lots.length, 2);
    assert.equal(lots[0].label, "letters");
    assert.equal(lots[1].label, "to-the-old-greenhouse");
    assert.equal(p.houses[p.lostIndex].lot?.letterDoor, true);
    assert.equal(p.houses[p.lostIndex].label, "to-the-old-greenhouse");
  });

  it("keeps every real page as a house and the front counter at the corner", () => {
    const p = buildStreet("/zzqq");
    assert.equal(p.houses[0].type, "counter");
    for (const s of SECTIONS.filter((s) => s.id !== "counter")) assert.ok(p.houses.some((h) => h.sectionId === s.id), s.id);
  });

  it("places the lost address alphabetically among the real houses", () => {
    // credits < ghost < parcels
    assert.deepEqual(ids("/ghost").slice(0, 4), ["counter", "credits", "lot-0", "parcels"]);
    // zebra sorts after stamps (the last real house)
    const z = ids("/zebra");
    assert.equal(z[z.length - 1], "lot-0");
  });

  it("numbers the plates in order along the gali", () => {
    const p = buildStreet("/a/b");
    assert.deepEqual(p.houses.map((h) => h.plate), p.houses.map((_, i) => String(i + 1)));
  });

  it("puts a missing room in the back garden of a real parent", () => {
    const p = buildStreet("/parcels/oops");
    const i = p.houses.findIndex((h) => h.id === "parcels");
    assert.equal(p.houses[i + 1].type, "lot");
    assert.equal(p.houses[i + 1].lot?.garden, true);
    assert.ok(p.kinds.includes("nested"));
    assert.equal(p.destination.basis, "parent");
    assert.equal(p.destination.sectionId, "parcels");
  });

  it("collapses a very deep address into a '... more' plot, keeping the last door", () => {
    const p = buildStreet("/a/b/c/d/e/f");
    const lots = p.houses.filter((h) => h.type === "lot");
    assert.equal(lots.length, 4);
    assert.equal(p.collapsed, 3);
    assert.equal(lots[1].lot?.collapsed, 3);
    assert.equal(lots[3].label, "f");
    assert.equal(p.houses[p.lostIndex].label, "f");
    assert.ok(p.kinds.includes("deep"));
  });

  it("handles a capital-letter variant of a real page", () => {
    const p = buildStreet("/PARCELS");
    assert.ok(p.kinds.includes("case"));
    assert.equal(p.primary, "case");
    assert.equal(p.destination.basis, "case");
    assert.equal(p.destination.sectionId, "parcels");
    assert.equal(p.destination.confident, true);
    assert.ok(p.houses.some((h) => h.type === "lot"), "the mis-capitalised address still gets its own door");
  });
});

describe("street engine: reading the address", () => {
  it("finds the destination from the words, and proves it with text from the real page", () => {
    const d = buildStreet("/letters/to-the-old-greenhouse").destination;
    assert.equal(d.sectionId, "parcels");
    assert.equal(d.basis, "text");
    assert.equal(d.word, "greenhouse");
    assert.match(d.evidence ?? "", /greenhouse/i);
  });

  it("forgives a spelling mistake and says so", () => {
    const p = buildStreet("/greenhus");
    assert.equal(p.destination.sectionId, "parcels");
    assert.equal(p.destination.basis, "typo");
    assert.ok(p.kinds.includes("typo"));
  });

  it("is honest when it cannot read the address", () => {
    for (const path of ["/asdfgh", "/zzqq/xkcd", "/q"]) {
      const d = buildStreet(path).destination;
      assert.equal(d.confident, false, path);
      assert.equal(d.sectionId, "counter", path);
      assert.equal(d.basis, "none", path);
    }
  });

  it("recognises each kind of address from a visible pattern", () => {
    assert.equal(buildStreet("/wp-admin").primary, "probe");
    assert.equal(buildStreet("/.env").primary, "probe");
    assert.equal(buildStreet("/a/../b").primary, "probe");
    assert.equal(buildStreet("/foo/bar.pdf").primary, "file");
    assert.equal(buildStreet("/index.php").primary, "file");
    assert.ok(buildStreet("/orders/48213").kinds.includes("numeric"));
    assert.ok(buildStreet("/2019/05/my-first-post").kinds.includes("dated"));
    assert.ok(buildStreet("/posts/2019-05-12").kinds.includes("dated"));
    assert.ok(buildStreet("/item/3f2504e0-4f89-41d3-9a0c-0305e82c3301").kinds.includes("uuid"));
    assert.ok(buildStreet("/" + encodeURIComponent("\u{1F400}ال")).kinds.includes("unicode"));
    assert.equal(buildStreet("/something-ordinary").primary, "plain");
  });

  it("does not mistake an ordinary word for a probe", () => {
    assert.notEqual(buildStreet("/administration-of-seeds").primary, "probe");
    assert.notEqual(buildStreet("/shell-collection").primary, "probe");
  });

  it("survives malformed and odd input without throwing", () => {
    for (const raw of ["", "/", "/%zz", "/%E0%A4%A", "////", "/a//b", "/" + "x".repeat(5000), "/<script>alert(1)</script>", "/ ", "/\u0000"]) {
      assert.doesNotThrow(() => buildStreet(raw), raw.slice(0, 20));
      const p = buildStreet(raw);
      assert.ok(p.houses.length >= 6, "always has the real houses");
      assert.ok(p.lostIndex >= 0, "always has a letter's door");
      assert.ok(p.houses[p.lostIndex].type === "lot");
    }
  });
});

describe("street engine: determinism", () => {
  it("builds the same gali for the same address, whatever the capitals", () => {
    const a = buildStreet("/letters/to-the-old-greenhouse");
    assert.deepEqual(a, buildStreet("/letters/to-the-old-greenhouse"));
    assert.equal(buildStreet("/Ghost").seed, buildStreet("/ghost").seed);
  });

  it("builds visibly different galis for different addresses", () => {
    const paths = ["/ghost", "/lorem/ipsum", "/foo/bar/baz", "/quokka-stampede", "/xylophone", "/my-old-page", "/2019/05/hello", "/a/b/c", "/news", "/team-photo", "/kittens", "/wp-login"];
    const sig = (p: string) => JSON.stringify(buildStreet(p).houses.filter((h) => h.type === "lot").map((h) => [h.label, h.spec]));
    assert.equal(new Set(paths.map(sig)).size, paths.length);
    assert.ok(new Set(paths.map((p) => buildStreet(p).sky)).size >= 3, "skies vary");
  });

  it("gives the lost address a stable PIN code starting with 404", () => {
    const pin = buildStreet("/ghost").pin;
    assert.match(pin, /^404\d{3}$/);
    assert.equal(pin, buildStreet("/GHOST").pin);
  });
});

describe("street engine: memory and directions", () => {
  const entries: TownEntry[] = [
    { a: "/old-one", t: 1 },
    { a: "/old-two", t: 2, to: "rates" },
  ];

  it("draws earlier addresses as ghost houses at the far end", () => {
    const p = buildStreet("/ghost");
    const all = withGhosts(p, entries);
    assert.equal(all.length, p.houses.length + 2);
    assert.equal(all[all.length - 1].type, "ghost");
    assert.equal(all[all.length - 1].ghost?.address, "/old-two");
    assert.equal(all[all.length - 1].plate, String(all.length));
  });

  it("works out how many doors lie between two houses", () => {
    const p = buildStreet("/ghost");
    assert.deepEqual(doorsBetween(p.houses, "counter", "counter"), { count: 0, dir: "here" });
    const r = doorsBetween(p.houses, p.houses[p.lostIndex].id, "counter");
    assert.equal(r.dir, "left");
    assert.equal(r.count, p.lostIndex);
    assert.equal(doorsBetween(p.houses, "counter", "nope").dir, "here");
  });

  it("describes the whole gali in words, for people without the drawing", () => {
    const lines = describePlan(buildStreet("/letters/to-the-old-greenhouse"));
    assert.ok(lines.some((l) => /your letter's door/.test(l)));
    assert.ok(lines.some((l) => /Seeds & Parcels/.test(l)));
    assert.ok(lines.length >= 8);
  });
});

describe("kinds helpers", () => {
  it("splits and classifies paths", () => {
    assert.deepEqual(splitPath("/a//b/c?x=1#y"), ["a", "b", "c"]);
    assert.equal(extensionOf("photo.JPG"), "jpg");
    assert.equal(extensionOf("v1.2"), null);
    assert.deepEqual(classifySegments(["2019", "05", "post"]).slice(0, 2), ["dated", "dated"]);
    assert.deepEqual(patternKinds(["a", "b", "c", "d"], ["word", "word", "word", "word"]), ["deep"]);
  });
});
