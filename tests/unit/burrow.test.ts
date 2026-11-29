import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CHAMBER_RY,
  EDGES,
  MAP_HEIGHT,
  MAP_WIDTH,
  NODES,
  describeRoute,
  routeBetween,
  routePath,
  routeToPage,
  type NodeId,
} from "../../lib/burrow";
import { SECTIONS } from "../../lib/sections";

const connected = (a: NodeId, b: NodeId) => EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

describe("Burrow Map routes", () => {
  it("has a chamber for every real page, plus the desk and the surface", () => {
    const ids = new Set(Object.keys(NODES));
    for (const s of SECTIONS) assert.ok(ids.has(s.id), `missing chamber for ${s.id}`);
    assert.ok(ids.has("desk") && ids.has("surface"));
  });

  it("every tunnel joins two known chambers", () => {
    for (const [a, b] of EDGES) assert.ok(NODES[a] && NODES[b], `${a}-${b}`);
  });

  it("can reach every page from the dead letter desk, along real tunnels", () => {
    for (const s of SECTIONS) {
      const route = routeToPage(s.id);
      assert.equal(route[0], "desk");
      assert.ok(route.includes(s.id), `route to ${s.id} never arrives`);
      for (let i = 1; i < route.length; i++) assert.ok(connected(route[i - 1], route[i]), `${route[i - 1]} -> ${route[i]}`);
    }
  });

  it("finds a shortest route", () => {
    assert.deepEqual(routeBetween("desk", "parcels"), ["desk", "parcels"]);
    assert.deepEqual(routeBetween("desk", "counter"), ["desk", "counter"]);
    assert.ok(routeBetween("desk", "credits").length <= 4);
  });

  it("going home carries on up the shaft to the surface", () => {
    const route = routeToPage("counter");
    assert.equal(route[route.length - 1], "surface");
    assert.match(describeRoute(route), /up the shaft to the surface$/);
  });

  it("describes a route in words", () => {
    assert.equal(describeRoute(routeToPage("parcels")), "Dead letter desk, then Seeds & Parcels");
  });

  it("draws the route along the same coordinates as the chambers", () => {
    const d = routePath(routeToPage("rates"));
    assert.ok(d.startsWith(`M${NODES.desk.x} ${NODES.desk.y}`));
    assert.ok(d.endsWith(`${NODES.rates.x} ${NODES.rates.y}`));
  });
});

describe("Burrow Map layout", () => {
  const chambers = (Object.keys(NODES) as NodeId[]).filter((id) => id !== "surface");

  it("keeps every chamber inside the map", () => {
    for (const id of chambers) {
      const n = NODES[id];
      assert.ok(n.x - n.rx >= 0 && n.x + n.rx <= MAP_WIDTH, `${id} leaves the map sideways`);
      assert.ok(n.y - CHAMBER_RY >= 0 && n.y + CHAMBER_RY <= MAP_HEIGHT, `${id} leaves the map vertically`);
    }
  });

  it("never lets two chambers overlap", () => {
    for (let i = 0; i < chambers.length; i++) {
      for (let j = i + 1; j < chambers.length; j++) {
        const a = NODES[chambers[i]];
        const b = NODES[chambers[j]];
        const apartX = Math.abs(a.x - b.x) >= a.rx + b.rx;
        const apartY = Math.abs(a.y - b.y) >= CHAMBER_RY * 2;
        assert.ok(apartX || apartY, `${a.id} overlaps ${b.id}`);
      }
    }
  });
});
