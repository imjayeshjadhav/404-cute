import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SIGN_FOR, VIEW_H, VIEW_W, ghostify, housePrims, lotPrims, primsToSvg, specFor, specForAddress, specForSection } from "../../lib/street/house";
import { SECTIONS } from "../../lib/sections";

describe("house drawing", () => {
  it("is deterministic: the same key always draws the same house", () => {
    assert.deepEqual(specFor("x"), specFor("x"));
    assert.deepEqual(housePrims(specFor("x")), housePrims(specFor("x")));
    assert.deepEqual(specForAddress("/Ghost"), specForAddress("/ghost"));
  });

  it("makes plenty of different houses", () => {
    const sigs = new Set(Array.from({ length: 300 }, (_, i) => JSON.stringify(specFor(`address:/page-${i}`))));
    assert.ok(sigs.size >= 280, `only ${sigs.size} distinct houses in 300`);
  });

  it("draws every house inside the picture, with finite numbers", () => {
    for (let i = 0; i < 200; i++) {
      for (const p of housePrims(specFor(`k${i}`, i % 3 === 0 ? "shop" : undefined))) {
        for (const [k, v] of Object.entries(p.a)) {
          if (typeof v === "number") assert.ok(Number.isFinite(v), `${p.t}.${k} is not finite`);
        }
        if (p.t === "rect") {
          const { x, y, width, height } = p.a as Record<string, number>;
          assert.ok(x >= -1 && x + width <= VIEW_W + 1 && y >= -1 && y + height <= VIEW_H + 1, `rect out of bounds: ${JSON.stringify(p.a)}`);
        }
        if (p.t === "circle") {
          const { cx, cy, r } = p.a as Record<string, number>;
          assert.ok(cx - r >= -1 && cx + r <= VIEW_W + 1 && cy - r >= -1 && cy + r <= VIEW_H + 1, `circle out of bounds: ${JSON.stringify(p.a)}`);
        }
      }
    }
  });

  it("gives each real page its own signature, and a door you can open and a letterbox you can peek through", () => {
    for (const s of SECTIONS) {
      const spec = specForSection(s.id);
      assert.equal(spec.sign, SIGN_FOR[s.id], s.id);
      const parts = housePrims(spec).map((p) => p.part);
      for (const need of ["door", "doorway", "letterbox", "glass"]) assert.ok(parts.includes(need as never), `${s.id} lacks ${need}`);
    }
  });

  it("never puts user text in a drawing, and serialises to a clean SVG string", () => {
    const svg = primsToSvg(housePrims(specForAddress('/<script>alert("x")</script>')), { width: 100, height: 170 });
    assert.ok(svg.startsWith("<svg"));
    assert.ok(!/<script|onerror|javascript:/i.test(svg));
    assert.ok(!svg.includes("alert"));
    assert.equal((svg.match(/<svg/g) ?? []).length, 1);
  });

  it("outlines a ghost house without filling anything", () => {
    for (const p of ghostify(housePrims(specForAddress("/old")))) assert.equal(p.a.fill, "none");
  });

  it("draws a lone doorway on the letter's plot, and a fence on the others", () => {
    const door = lotPrims({ kind: "word", letterDoor: true, ghost: specForAddress("/x") });
    assert.ok(door.some((p) => p.part === "door") && door.some((p) => p.part === "letterbox"));
    const plain = lotPrims({ kind: "word", letterDoor: false, ghost: specForAddress("/x") });
    assert.ok(!plain.some((p) => p.part === "door"));
    for (const kind of ["probe", "file", "dated", "uuid", "numeric", "unicode"] as const) {
      assert.doesNotThrow(() => lotPrims({ kind, letterDoor: true, ghost: specForAddress("/x") }));
    }
  });
});
