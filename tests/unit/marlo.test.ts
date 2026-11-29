import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { greeting, sortedLine, tenantNote } from "../../lib/marlo";
import { sortLetter } from "../../lib/sorter";
import { SECTIONS } from "../../lib/sections";

const noteText = (path: string, visits: number) => {
  const n = tenantNote(sortLetter(path), visits);
  return [...n.lines, n.signoff].join(" ");
};

describe("tenant notes", () => {
  it("are built from the words in the lost address", () => {
    assert.match(noteText("/quokka-stampede", 1) + noteText("/quokka-stampede", 2), /quokka|stampede/);
  });

  it("differ from one invented address to the next", () => {
    const notes = new Set(["/foo/bar-baz", "/lorem/ipsum-dolor", "/quokka-stampede", "/xylophone/hall"].map((p) => noteText(p, 1)));
    assert.equal(notes.size, 4);
  });

  it("change from visit to visit, and keep changing after the third", () => {
    const path = "/letters/to-the-old-greenhouse";
    const seen = new Set([1, 2, 3, 4, 5, 6, 7].map((v) => noteText(path, v)));
    assert.ok(seen.size >= 5, `only ${seen.size} different notes over 7 visits`);
  });

  it("never print the template placeholders", () => {
    for (const v of [1, 2, 3, 4]) assert.ok(!/\{[wn]\}/.test(noteText("/some/path", v)));
  });

  it("copes with an address that has no readable words", () => {
    assert.doesNotThrow(() => tenantNote(sortLetter("/"), 1));
    assert.match(noteText("/", 1), /furniture/);
  });
});

describe("Marlo's lines", () => {
  it("greets returning visitors, even when the address is smudged", () => {
    assert.match(greeting(2), /again/i);
    assert.match(greeting(3), /regular/i);
    assert.match(greeting(1, false), /smudged/i);
    assert.match(greeting(2, false), /again/i);
    assert.match(greeting(3, false), /regular/i);
  });

  it("explains a delivery by what the visitor was after when the address was unreadable", () => {
    for (const s of SECTIONS) assert.match(sortedLine(s.id, false), new RegExp(s.label.replace(/[&]/g, "\\&")));
    assert.match(sortedLine("parcels", false), /looking for something to buy or find/);
  });
});
