import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanAddress, editDistance, formatPin, pinCode, readWords, sortLetter } from "../../lib/sorter";

describe("sortLetter", () => {
  it("sorts the demo address into Seeds & Parcels and explains why", () => {
    const o = sortLetter("/letters/to-the-old-greenhouse");
    assert.equal(o.best.id, "parcels");
    assert.equal(o.confident, true);
    assert.equal(o.best.reason?.word, "greenhouse");
    assert.equal(o.best.reason?.kind, "exact");
  });

  it("forgives a misspelling", () => {
    const o = sortLetter("/greenhus");
    assert.equal(o.best.id, "parcels");
    assert.equal(o.best.reason?.kind, "close");
  });

  it("ignores letter case", () => {
    assert.equal(sortLetter("/PARCELS").best.id, "parcels");
  });

  it("finds a word inside a longer address", () => {
    assert.equal(sortLetter("/a/very/long/path/with-the-price-list.html").best.id, "rates");
  });

  it("is honest about gibberish: not confident, falls back to the front counter", () => {
    for (const path of ["/asdfgh", "/zzqq/xkcd", "/q"]) {
      const o = sortLetter(path);
      assert.equal(o.confident, false, path);
      assert.equal(o.best.id, "counter", path);
    }
  });

  it("always returns a ranking of every drawer", () => {
    assert.equal(sortLetter("/anything").ranking.length, 6);
  });
});

describe("cleanAddress and readWords", () => {
  it("survives malformed percent-encoding", () => {
    assert.doesNotThrow(() => cleanAddress("/%zz"));
    assert.doesNotThrow(() => cleanAddress("/%E0%A4%A"));
  });

  it("strips control characters and keeps a leading slash", () => {
    assert.equal(cleanAddress("/a\u0000b\nc"), "/abc");
    assert.ok(cleanAddress("no-slash").startsWith("/"));
  });

  it("treats a trailing slash as the same address", () => {
    assert.equal(cleanAddress("/ghost/"), "/ghost");
    assert.equal(cleanAddress("/a/b/"), "/a/b");
    assert.equal(cleanAddress("/"), "/");
  });

  it("truncates very long addresses", () => {
    assert.ok(cleanAddress(`/${"a".repeat(500)}`).length <= 96);
  });

  it("does not turn markup into anything but text", () => {
    const words = readWords(cleanAddress("/<script>alert(1)</script>"));
    assert.ok(words.every((w) => /^[a-z0-9]+$/.test(w)));
  });

  it("splits camelCase and drops stopwords and numbers", () => {
    assert.deepEqual(readWords("/oldGreenhouse/the/2024"), ["greenhouse"]);
  });
});

describe("editDistance", () => {
  it("counts substitutions, insertions and a transposition as one edit", () => {
    assert.equal(editDistance("kitten", "sitting"), 3);
    assert.equal(editDistance("ab", "ba"), 1);
    assert.equal(editDistance("", "abc"), 3);
  });
});

describe("pinCode", () => {
  it("is stable per address, ignores capitals, and starts with 404", () => {
    assert.equal(pinCode("/x"), pinCode("/X"));
    assert.match(pinCode("/x"), /^404\d{3}$/);
    assert.equal(formatPin("404217"), "404 217");
  });
});