import { hashString } from "../sorter";
import type { SegmentKind } from "./kinds";

/**
 * Drawing the houses of the gali, as data. A house is a HouseSpec (a handful
 * of small numbers), and housePrims() turns a spec into a list of drawing
 * primitives. The browser renders the primitives as SVG elements; the
 * postcard route serialises the very same primitives to an SVG string, so
 * there is one drawing routine. Primitives never contain user text, so an
 * address can never inject markup into a drawing.
 *
 * Specs come from a hash, not a random number generator: the same address
 * always builds the same house, everywhere it appears.
 */
export type Sign = "shop" | "greenhouse" | "scales" | "clock" | "register" | "receipt";

export interface HouseSpec {
  floors: 2 | 3 | 4;
  width: number;
  wall: number;
  roof: number;
  /** 0 tiled gable, 1 flat roof with a chhatri, 2 haveli parapet, 3 pointed gable, 4 lean-to. */
  roofStyle: 0 | 1 | 2 | 3 | 4;
  door: number;
  doorStyle: 0 | 1 | 2;
  doorX: number;
  /** 0 bare, 1 striped awning, 2 marigold toran. */
  decor: 0 | 1 | 2;
  chimney: boolean;
  jharokha: boolean;
  jharokhaFloor: number;
  windows: number[];
  windowStyle: 0 | 1 | 2;
  groundWindow: boolean;
  sign?: Sign;
}

export interface Prim {
  t: "rect" | "path" | "circle" | "ellipse" | "line" | "polygon";
  a: Record<string, string | number>;
  /** Named parts the page styles and animates (a door opening, windows lighting up). */
  part?: "door" | "doorway" | "glass" | "smoke" | "letterbox" | "flame" | "sign" | "ghost";
}

export const VIEW_W = 120;
export const VIEW_H = 204;
export const GROUND = 190;

export const INK = "#a8173b";
const GRAPHITE = "#6d6461";
const CREAM = "#fff6d6";
const WALLS = ["#fff6d6", "#fbd0da", "#f6e19a", "#d9e4f5", "#d6ecd9"];
const ROOFS = ["#b8532e", "#c21e46", "#2f4d8f", "#5a3e2e", "#256b3e"];
const DOORS = ["#c21e46", "#2f4d8f", "#256b3e", "#e8a33d", "#5a3e2e"];
const MARIGOLD = "#e8a33d";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A four-storey house has no headroom for a chhatri or a pointed gable, so it gets a lower roof. */
function fitRoof(spec: HouseSpec): HouseSpec {
  if (spec.floors < 4) return spec;
  const lower = ([0, 2, 4, 0, 2] as const)[spec.roofStyle];
  return { ...spec, roofStyle: lower };
}

export function specFor(key: string, sign?: Sign): HouseSpec {
  const r = rng(hashString(`house:${key}`));
  const pick = (n: number) => Math.floor(r() * n);
  const floors = (2 + pick(3)) as 2 | 3 | 4;
  const doorStyle = pick(3) as 0 | 1 | 2;
  const doorX = doorStyle === 2 ? 60 : 60 + (pick(3) - 1) * 14;
  const jharokha = floors >= 3 && r() < 0.55;
  return fitRoof({
    floors,
    width: 84 + pick(3) * 4,
    wall: pick(WALLS.length),
    roof: pick(ROOFS.length),
    roofStyle: pick(5) as HouseSpec["roofStyle"],
    door: pick(DOORS.length),
    doorStyle,
    doorX,
    decor: pick(3) as 0 | 1 | 2,
    chimney: r() < 0.5,
    jharokha,
    jharokhaFloor: floors >= 3 ? pick(floors - 2) + (floors === 4 ? 0 : 0) : 0,
    windows: Array.from({ length: floors - 1 }, () => 1 + pick(3)),
    windowStyle: pick(3) as 0 | 1 | 2,
    groundWindow: doorX !== 60,
    sign,
  });
}

export const SIGN_FOR: Record<string, Sign> = {
  counter: "shop",
  parcels: "greenhouse",
  rates: "scales",
  staff: "clock",
  stamps: "register",
  credits: "receipt",
};

/** Real pages get fixed, recognisable houses. */
export function specForSection(id: string): HouseSpec {
  const base = specFor(`section:${id}`, SIGN_FOR[id]);
  // A real house always has its signature, never a bare facade.
  return fitRoof({ ...base, floors: Math.max(base.floors, 3) as 3 | 4, jharokha: id !== "rates" && id !== "credits", jharokhaFloor: 1 });
}

export function specForAddress(address: string): HouseSpec {
  return specFor(`address:${address.toLowerCase()}`);
}

const n = (x: number) => Math.round(x * 10) / 10;
const R = (x: number, y: number, w: number, h: number, a: Prim["a"] = {}, part?: Prim["part"]): Prim => ({
  t: "rect",
  a: { x: n(x), y: n(y), width: n(w), height: n(h), ...a },
  part,
});
const L = (x1: number, y1: number, x2: number, y2: number, a: Prim["a"] = {}): Prim => ({
  t: "line",
  a: { x1: n(x1), y1: n(y1), x2: n(x2), y2: n(y2), stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round", ...a },
});
const POLY = (pts: [number, number][], a: Prim["a"] = {}): Prim => ({
  t: "polygon",
  a: { points: pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" "), "stroke-linejoin": "round", ...a },
});
const PATH = (d: string, a: Prim["a"] = {}, part?: Prim["part"]): Prim => ({ t: "path", a: { d, ...a }, part });
const C = (cx: number, cy: number, r: number, a: Prim["a"] = {}, part?: Prim["part"]): Prim => ({
  t: "circle",
  a: { cx: n(cx), cy: n(cy), r: n(r), ...a },
  part,
});
const E = (cx: number, cy: number, rx: number, ry: number, a: Prim["a"] = {}): Prim => ({
  t: "ellipse",
  a: { cx: n(cx), cy: n(cy), rx: n(rx), ry: n(ry), ...a },
});
const line = { stroke: INK, "stroke-width": 2.5 };

function windowPrims(cx: number, cy: number, style: number): Prim[] {
  const glass = { fill: "#cfdcf2", ...line, "stroke-width": 2 };
  const P: Prim[] = [];
  if (style === 0) {
    P.push({ ...R(cx - 7, cy - 9, 14, 18, glass), part: "glass" });
    P.push(L(cx, cy - 9, cx, cy + 9, { "stroke-width": 1.2 }), L(cx - 7, cy, cx + 7, cy, { "stroke-width": 1.2 }));
  } else if (style === 1) {
    P.push(PATH(`M${n(cx - 7)} ${n(cy + 9)}V${n(cy - 2)}A7 7 0 0 1 ${n(cx + 7)} ${n(cy - 2)}V${n(cy + 9)}Z`, glass, "glass"));
    P.push(L(cx, cy - 8, cx, cy + 9, { "stroke-width": 1.2 }));
  } else {
    P.push(C(cx, cy, 8, glass, "glass"));
    P.push(L(cx - 8, cy, cx + 8, cy, { "stroke-width": 1.2 }), L(cx, cy - 8, cx, cy + 8, { "stroke-width": 1.2 }));
  }
  return P;
}

/** A jharokha: the projecting balcony window, with an arch, brackets and a little dome. */
function jharokhaPrims(cx: number, y: number): Prim[] {
  return [
    POLY([[cx - 9, y + 26], [cx - 4, y + 32], [cx + 4, y + 32], [cx + 9, y + 26]], { fill: "#f1d684", ...line, "stroke-width": 2 }),
    R(cx - 11, y + 8, 22, 19, { fill: "#f6e19a", ...line, "stroke-width": 2 }),
    PATH(`M${cx - 6} ${y + 26}V${y + 16}A6 6 0 0 1 ${cx + 6} ${y + 16}V${y + 26}Z`, { fill: "#cfdcf2", stroke: INK, "stroke-width": 1.8 }, "glass"),
    PATH(`M${cx - 12} ${y + 8}Q${cx} ${y - 8} ${cx + 12} ${y + 8}Z`, { fill: "#c21e46", ...line, "stroke-width": 2 }),
    C(cx, y - 4, 1.8, { fill: MARIGOLD, stroke: INK, "stroke-width": 1 }),
  ];
}

function doorPrims(spec: HouseSpec): Prim[] {
  const dx = spec.doorX;
  const dw = spec.doorStyle === 2 ? 26 : 20;
  const dh = 30;
  const x = dx - dw / 2;
  const top = GROUND - dh;
  const leafFill = DOORS[spec.door];
  const shape = (inset = 0): string =>
    spec.doorStyle === 0
      ? `M${n(x + inset)} ${GROUND}V${n(top + 8)}A${n(dw / 2 - inset)} 8 0 0 1 ${n(x + dw - inset)} ${n(top + 8)}V${GROUND}Z`
      : `M${n(x + inset)} ${GROUND}V${n(top + inset)}H${n(x + dw - inset)}V${GROUND}Z`;
  const P: Prim[] = [
    PATH(shape(), { fill: "#3b271c", stroke: INK, "stroke-width": 2.5, class: "doorway" }, "doorway"),
    PATH(shape(1.5), { fill: leafFill, stroke: INK, "stroke-width": 2, class: "door-leaf" }, "door"),
  ];
  if (spec.doorStyle === 2) P.push(L(dx, top + 2, dx, GROUND, { "stroke-width": 1.4 }));
  P.push(C(dx + dw / 2 - 5, GROUND - 14, 1.5, { fill: CREAM, stroke: INK, "stroke-width": 1 }));
  // brass letterbox (the peek)
  P.push(R(dx - 5, GROUND - 22, 10, 4, { fill: "#d9a441", stroke: INK, "stroke-width": 1.2, class: "letterbox" }, "letterbox"));
  return P;
}

function decorPrims(spec: HouseSpec): Prim[] {
  const dx = spec.doorX;
  const y = GROUND - 36;
  if (spec.decor === 1) {
    return [
      POLY([[dx - 17, y], [dx + 17, y], [dx + 21, y + 9], [dx - 21, y + 9]], { fill: CREAM, ...line, "stroke-width": 2 }),
      POLY([[dx - 9, y], [dx - 3, y], [dx - 4, y + 9], [dx - 12, y + 9]], { fill: INK }),
      POLY([[dx + 3, y], [dx + 9, y], [dx + 12, y + 9], [dx + 4, y + 9]], { fill: INK }),
    ];
  }
  if (spec.decor === 2) {
    // marigold toran: a garland drooping over the doorway
    const P: Prim[] = [PATH(`M${dx - 15} ${y + 2}Q${dx} ${y + 14} ${dx + 15} ${y + 2}`, { fill: "none", stroke: "#256b3e", "stroke-width": 1.2 })];
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const px = dx - 15 + 30 * t;
      const py = y + 2 + 24 * t * (1 - t);
      P.push(C(px, py, 2.7, { fill: i % 2 ? MARIGOLD : "#f2b84b", stroke: "#9a4f00", "stroke-width": 0.8 }));
    }
    return P;
  }
  return [];
}

function roofPrims(spec: HouseSpec, x0: number, x1: number, top: number): { back: Prim[]; front: Prim[]; height: number } {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const fill = ROOFS[spec.roof];
  const back: Prim[] = [];
  const front: Prim[] = [];
  let height = 34;
  switch (spec.roofStyle) {
    case 0: {
      height = 34;
      front.push(POLY([[x0 - 6, top], [cx, top - 34], [x1 + 6, top]], { fill, ...line }));
      for (const h of [9, 19, 28]) {
        const half = ((w + 12) / 2) * (1 - h / 34);
        front.push(L(cx - half, top - h, cx + half, top - h, { stroke: CREAM, "stroke-width": 1, opacity: 0.55 }));
      }
      break;
    }
    case 1: {
      height = 58;
      front.push(R(x0 - 3, top - 9, w + 6, 9, { fill, ...line }));
      front.push(R(cx - 16, top - 12, 32, 3, { fill: CREAM, stroke: INK, "stroke-width": 1.6 }));
      for (const px of [cx - 14, cx - 1.5, cx + 11]) front.push(R(px, top - 26, 3, 14, { fill: CREAM, stroke: INK, "stroke-width": 1.2 }));
      front.push(PATH(`M${n(cx - 18)} ${top - 26}Q${n(cx)} ${top - 54} ${n(cx + 18)} ${top - 26}Z`, { fill, ...line, "stroke-width": 2 }));
      front.push(L(cx, top - 52, cx, top - 60, { "stroke-width": 1.5 }), C(cx, top - 61, 1.8, { fill: MARIGOLD, stroke: INK, "stroke-width": 1 }));
      break;
    }
    case 2: {
      height = 18;
      front.push(R(x0 - 3, top - 8, w + 6, 8, { fill, ...line }));
      const count = Math.floor(w / 13);
      const gap = (w + 6) / count;
      for (let i = 0; i < count; i++) {
        const mx = x0 - 3 + gap * i + (gap - 8) / 2;
        front.push(PATH(`M${n(mx)} ${top - 8}V${top - 13}A4 4 0 0 1 ${n(mx + 8)} ${top - 13}V${top - 8}Z`, { fill, ...line, "stroke-width": 2 }));
      }
      break;
    }
    case 3: {
      height = 50;
      front.push(POLY([[x0 - 2, top], [cx, top - 50], [x1 + 2, top]], { fill, ...line }));
      front.push(L(cx, top - 50, cx, top - 58, { "stroke-width": 1.5 }), C(cx, top - 59, 2, { fill: CREAM, stroke: INK, "stroke-width": 1.2 }));
      break;
    }
    default: {
      height = 30;
      front.push(POLY([[x0 - 5, top], [x0 - 5, top - 12], [x1 + 5, top - 30], [x1 + 5, top]], { fill, ...line }));
      for (const f of [0.3, 0.6]) {
        front.push(L(x0 - 5, top - 12 * (1 - f) - 0, x1 + 5, top - 30 * f - 12 * (1 - f) * 0, { stroke: CREAM, "stroke-width": 1, opacity: 0.5 }));
      }
    }
  }
  const chTop = top - height + (spec.roofStyle === 3 ? 22 : 8) - 6;
  // no chimney when there is no headroom left for its smoke
  if (spec.chimney && (spec.roofStyle === 0 || spec.roofStyle === 4 || spec.roofStyle === 3) && chTop >= 22) {
    const chx = x1 - 24;
    back.push(R(chx, chTop, 11, top - chTop, { fill: "#e9c9a0", stroke: INK, "stroke-width": 2 }));
    back.push(
      C(chx + 5, chTop - 6, 3, { fill: "#fff", stroke: GRAPHITE, "stroke-width": 1, opacity: 0.8 }, "smoke"),
      C(chx + 9, chTop - 13, 4.5, { fill: "#fff", stroke: GRAPHITE, "stroke-width": 1, opacity: 0.6 }, "smoke"),
    );
  }
  return { back, front, height };
}

function signPrims(sign: Sign, ctx: { x0: number; x1: number; top: number; doorX: number }): Prim[] {
  const { x0, x1, top, doorX } = ctx;
  const cx = (x0 + x1) / 2;
  switch (sign) {
    case "shop": {
      // India Post red pillar box beside the door, and an envelope board on the wall
      const px = doorX < 60 ? x1 - 14 : x0 + 14;
      return [
        R(px - 6, GROUND - 32, 12, 32, { fill: "#c21e46", stroke: INK, "stroke-width": 2 }),
        PATH(`M${px - 6} ${GROUND - 32}Q${px} ${GROUND - 42} ${px + 6} ${GROUND - 32}Z`, { fill: "#c21e46", stroke: INK, "stroke-width": 2 }),
        R(px - 3.5, GROUND - 25, 7, 2.5, { fill: "#3b271c" }),
        R(cx - 13, top + 8, 26, 16, { fill: CREAM, stroke: INK, "stroke-width": 2 }, "sign"),
        PATH(`M${cx - 13} ${top + 8}L${cx} ${top + 17}L${cx + 13} ${top + 8}`, { fill: "none", stroke: INK, "stroke-width": 1.6 }),
      ];
    }
    case "greenhouse": {
      const gx = doorX < 60 ? x1 - 36 : x0 + 8;
      return [
        R(gx, GROUND - 34, 28, 30, { fill: "#d9e4f5", stroke: INK, "stroke-width": 2 }, "glass"),
        L(gx + 14, GROUND - 34, gx + 14, GROUND - 4, { "stroke-width": 1.1 }),
        L(gx, GROUND - 19, gx + 28, GROUND - 19, { "stroke-width": 1.1 }),
        L(gx + 8, GROUND - 4, gx + 8, GROUND - 15, { stroke: "#256b3e", "stroke-width": 2 }),
        C(gx + 8, GROUND - 17, 3.5, { fill: "#e8553d", stroke: INK, "stroke-width": 1 }),
        C(gx + 20, GROUND - 9, 3, { fill: "#e8553d", stroke: INK, "stroke-width": 1 }),
      ];
    }
    case "scales": {
      const y = top + 8;
      return [
        L(cx, y, cx, y + 26, { "stroke-width": 2 }),
        L(cx - 17, y + 4, cx + 17, y + 4, { "stroke-width": 2 }),
        L(cx - 17, y + 4, cx - 17, y + 15, { "stroke-width": 1 }),
        L(cx + 17, y + 4, cx + 17, y + 15, { "stroke-width": 1 }),
        PATH(`M${cx - 24} ${y + 15}Q${cx - 17} ${y + 22} ${cx - 10} ${y + 15}Z`, { fill: "#d9a441", stroke: INK, "stroke-width": 1.5 }),
        PATH(`M${cx + 10} ${y + 15}Q${cx + 17} ${y + 22} ${cx + 24} ${y + 15}Z`, { fill: "#d9a441", stroke: INK, "stroke-width": 1.5 }),
      ];
    }
    case "clock": {
      const y = top + 16;
      return [
        C(cx, y, 11, { fill: CREAM, stroke: INK, "stroke-width": 2.2 }, "sign"),
        L(cx, y, cx, y - 7, { "stroke-width": 1.6 }),
        L(cx, y, cx + 5, y + 2, { "stroke-width": 1.6 }),
        C(cx, y, 1.2, { fill: INK }),
      ];
    }
    case "register": {
      const y = top + 8;
      return [
        R(cx - 15, y, 14, 18, { fill: CREAM, stroke: INK, "stroke-width": 1.8 }, "sign"),
        R(cx + 1, y, 14, 18, { fill: CREAM, stroke: INK, "stroke-width": 1.8 }),
        L(cx - 12, y + 5, cx - 4, y + 5, { "stroke-width": 1, opacity: 0.6 }),
        L(cx - 12, y + 9, cx - 4, y + 9, { "stroke-width": 1, opacity: 0.6 }),
        L(cx + 4, y + 5, cx + 12, y + 5, { "stroke-width": 1, opacity: 0.6 }),
        L(cx + 4, y + 9, cx + 12, y + 9, { "stroke-width": 1, opacity: 0.6 }),
      ];
    }
    default: {
      // a receipt streaming out of an upper window
      const sx = cx + 24;
      return [
        PATH(`M${sx} ${top + 24}l4 5-8 5 8 5-8 5 8 5-8 5 8 5-8 5 8 5`, { fill: "none", stroke: GRAPHITE, "stroke-width": 2.4, "stroke-linejoin": "round" }),
        R(sx - 5, top + 20, 10, 5, { fill: CREAM, stroke: INK, "stroke-width": 1.4 }, "sign"),
      ];
    }
  }
}

export function housePrims(spec: HouseSpec): Prim[] {
  const w = spec.width;
  const x0 = (VIEW_W - w) / 2;
  const x1 = x0 + w;
  const fh = 38;
  const bodyH = spec.floors * fh;
  const top = GROUND - bodyH;
  const roof = roofPrims(spec, x0, x1, top);
  const P: Prim[] = [...roof.back];

  // body, with pencil floor lines and a little hatching for shade
  P.push(R(x0, top, w, bodyH, { fill: WALLS[spec.wall], ...line }));
  for (let i = 1; i < spec.floors; i++) P.push(L(x0, top + i * fh, x1, top + i * fh, { opacity: 0.35, "stroke-width": 1.2 }));
  for (let i = 0; i < 5; i++) P.push(L(x1 - 8 + i * 1.4, top + 8 + i * 22, x1 - 3 + i * 1.4, top + 20 + i * 22, { opacity: 0.18, "stroke-width": 1 }));
  P.push(...roof.front);

  // upper floors: windows, with one jharokha
  for (let i = 0; i < spec.floors - 1; i++) {
    const y = top + i * fh;
    const count = spec.windows[i] ?? 1;
    const hasJharokha = spec.jharokha && i === Math.min(spec.jharokhaFloor, spec.floors - 2);
    for (let k = 0; k < count; k++) {
      const wx = x0 + (w * (k + 1)) / (count + 1);
      if (hasJharokha && k === Math.floor((count - 1) / 2)) P.push(...jharokhaPrims(wx, y));
      else P.push(...windowPrims(wx, y + 19, spec.windowStyle));
    }
  }

  // ground floor
  if (spec.groundWindow) {
    const gx = spec.doorX < 60 ? spec.doorX + 28 : spec.doorX - 28;
    P.push(...windowPrims(gx, GROUND - 20, spec.windowStyle));
  }
  if (spec.sign) P.push(...signPrims(spec.sign, { x0, x1, top, doorX: spec.doorX }));
  P.push(...doorPrims(spec), ...decorPrims(spec));

  // doorstep: a diya and a rangoli
  P.push(
    E(spec.doorX, GROUND + 7, 15, 3.6, { fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-dasharray": "2 2.5", opacity: 0.7 }),
    C(spec.doorX, GROUND + 7, 1.4, { fill: INK, opacity: 0.7 }),
    E(spec.doorX + 20, GROUND - 1.5, 4, 2, { fill: "#b8532e", stroke: INK, "stroke-width": 1.2 }),
    PATH(`M${n(spec.doorX + 20)} ${GROUND - 3}q-2.4 -3.5 0 -7q2.4 3.5 0 7`, { fill: MARIGOLD, stroke: "none" }, "flame"),
  );
  // the pavement line under the house
  P.push(L(6, GROUND, VIEW_W - 6, GROUND, { opacity: 0.6, "stroke-width": 1.4 }));
  return P;
}

/** Pencil outline of a house, for the ghost of a lost address (nothing filled, dashed). */
export function ghostify(prims: Prim[]): Prim[] {
  return prims
    .filter((p) => p.part !== "smoke" && p.part !== "flame" && p.part !== "letterbox")
    .map((p) => {
      const kept = Object.fromEntries(Object.entries(p.a).filter(([k]) => k !== "class"));
      return {
        t: p.t,
        part: p.part === "door" || p.part === "doorway" || p.part === "glass" ? undefined : p.part,
        a: { ...kept, fill: "none", stroke: GRAPHITE, "stroke-width": 1.6, "stroke-dasharray": "4 3", opacity: 0.6 },
      };
    });
}

/** What stands on a vacant plot. The last plot is the letter's own door: a lone doorway in an empty field. */
export function lotPrims(opts: { kind: SegmentKind; letterDoor: boolean; ghost: HouseSpec; ext?: string }): Prim[] {
  const P: Prim[] = [];
  const weeds = (x: number) =>
    PATH(`M${x} ${GROUND}q-3 -9 -7 -11M${x} ${GROUND}q1 -12 -1 -16M${x} ${GROUND}q4 -8 8 -9`, {
      fill: "none",
      stroke: "#256b3e",
      "stroke-width": 1.8,
      "stroke-linecap": "round",
    });

  if (!opts.letterDoor) {
    // an empty plot: pencilled fence, a signpost, some weeds
    P.push(L(8, GROUND, 112, GROUND, { opacity: 0.6, "stroke-width": 1.4 }));
    for (let x = 14; x <= 106; x += 13) P.push(L(x, GROUND, x, GROUND - 22, { "stroke-width": 2 }), L(x - 3, GROUND - 22, x + 3, GROUND - 22, { "stroke-width": 2 }));
    P.push(L(8, GROUND - 14, 112, GROUND - 14, { "stroke-width": 1.4, opacity: 0.7 }));
    P.push(L(86, GROUND - 22, 86, GROUND - 62, { stroke: "#5a3e2e", "stroke-width": 3 }));
    P.push(R(64, GROUND - 74, 44, 20, { fill: CREAM, stroke: INK, "stroke-width": 2 }, "sign"));
    P.push(L(70, GROUND - 68, 102, GROUND - 68, { opacity: 0.5, "stroke-width": 1.2 }), L(70, GROUND - 62, 96, GROUND - 62, { opacity: 0.5, "stroke-width": 1.2 }));
    P.push(weeds(30), weeds(60));
    return P;
  }

  // the letter's door: the ghost of the house that could have stood here, and a doorway in the field
  P.push(...ghostify(housePrims(opts.ghost)));
  const door = "M40 190V122A20 20 0 0 1 80 122V190Z";
  P.push(
    R(31, 96, 7, 94, { fill: "#f1d684", stroke: INK, "stroke-width": 2.2 }),
    R(82, 96, 7, 94, { fill: "#f1d684", stroke: INK, "stroke-width": 2.2 }),
    PATH("M27 96H93L88 86H32Z", { fill: "#b8532e", stroke: INK, "stroke-width": 2.2 }),
    PATH(door, { fill: "#3b271c", stroke: INK, "stroke-width": 2.5, class: "doorway" }, "doorway"),
    PATH("M41.5 190V122A18.5 18.5 0 0 1 78.5 122V190Z", { fill: "#e8a33d", stroke: INK, "stroke-width": 2, class: "door-leaf" }, "door"),
    C(71, 160, 2, { fill: CREAM, stroke: INK, "stroke-width": 1.2 }),
    R(54, 150, 12, 5, { fill: "#d9a441", stroke: INK, "stroke-width": 1.3, class: "letterbox" }, "letterbox"),
    // a toran still hanging over the empty doorway, from whoever lived here
    PATH("M38 102Q60 118 82 102", { fill: "none", stroke: "#256b3e", "stroke-width": 1.3 }),
  );
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    P.push(C(38 + 44 * t, 102 + 32 * t * (1 - t), 2.8, { fill: i % 2 ? MARIGOLD : "#f2b84b", stroke: "#9a4f00", "stroke-width": 0.8 }));
  }
  P.push(R(34, GROUND, 52, 4, { fill: "#f1d684", stroke: INK, "stroke-width": 1.5 }), weeds(18), weeds(104));

  // what the address looks like, in the plot
  switch (opts.kind) {
    case "probe":
      P.push(
        PATH("M52 150h16v14H52z", { fill: "#d9a441", stroke: INK, "stroke-width": 2 }),
        PATH("M55 150v-6a5 5 0 0 1 10 0v6", { fill: "none", stroke: INK, "stroke-width": 2.2 }),
        PATH("M32 176Q60 190 88 176", { fill: "none", stroke: GRAPHITE, "stroke-width": 2, "stroke-dasharray": "4 2.5" }),
      );
      break;
    case "file":
      P.push(R(94, GROUND - 22, 20, 20, { fill: "#e9c9a0", stroke: INK, "stroke-width": 2 }), L(94, GROUND - 14, 114, GROUND - 14, { "stroke-width": 1.2 }), L(104, GROUND - 22, 104, GROUND - 2, { "stroke-width": 1.2 }));
      break;
    case "dated":
      P.push(R(4, GROUND - 34, 22, 28, { fill: CREAM, stroke: INK, "stroke-width": 1.8, opacity: 0.85 }), R(4, GROUND - 34, 22, 7, { fill: INK, opacity: 0.8 }), L(8, GROUND - 20, 22, GROUND - 20, { opacity: 0.5, "stroke-width": 1 }), L(8, GROUND - 14, 20, GROUND - 14, { opacity: 0.5, "stroke-width": 1 }));
      break;
    case "uuid":
      P.push(PATH("M6 176q8 -14 16 0t16 0t16 0t16 0t16 0t16 0", { fill: "none", stroke: GRAPHITE, "stroke-width": 2, "stroke-dasharray": "3 2" }));
      break;
    default:
      break;
  }
  return P;
}

/** Serialises primitives to a standalone SVG string (for postcards). Attributes are generated here, never from user text. */
export function primsToSvg(prims: Prim[], size?: { width: number; height: number }): string {
  const esc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const body = prims
    .map((p) => {
      const attrs = Object.entries(p.a)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => `${k === "class" ? "class" : k}="${esc(v)}"`)
        .join(" ");
      return `<${p.t} ${attrs}/>`;
    })
    .join("");
  const wh = size ? ` width="${size.width}" height="${size.height}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}"${wh}>${body}</svg>`;
}
