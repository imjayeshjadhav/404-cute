import { SECTION_BY_ID, type SectionId } from "./sections";
import { hashString } from "./sorter";

/**
 * The Burrow Map: the site's real pages drawn as chambers joined by
 * tunnels, with the dead letter desk as the starting point and the surface
 * (home) at the top. Routes are found with a breadth-first search over the
 * tunnels, so "directions home" is computed, not hand-placed.
 */
export type NodeId = SectionId | "desk" | "surface";

export interface MapNode {
  id: NodeId;
  x: number;
  y: number;
  label: string;
  /** Half-width of the chamber, sized to its label. */
  rx: number;
}

export const MAP_WIDTH = 640;
export const MAP_HEIGHT = 330;
export const GROUND_Y = 40;
export const CHAMBER_RY = 26;

const POSITIONS: Record<NodeId, [number, number]> = {
  surface: [320, GROUND_Y],
  counter: [320, 86],
  parcels: [110, 135],
  stamps: [520, 135],
  rates: [310, 232],
  staff: [540, 262],
  credits: [584, 200],
  desk: [95, 268],
};

/** Short labels that fit inside a chamber. */
const LABELS: Record<NodeId, string> = {
  surface: "Home",
  desk: "Dead letter desk",
  counter: SECTION_BY_ID.counter.label,
  parcels: SECTION_BY_ID.parcels.label,
  stamps: SECTION_BY_ID.stamps.label,
  rates: SECTION_BY_ID.rates.label,
  staff: "The staff",
  credits: SECTION_BY_ID.credits.label,
};

export const NODES: Record<NodeId, MapNode> = Object.fromEntries(
  (Object.keys(POSITIONS) as NodeId[]).map((id) => {
    const [x, y] = POSITIONS[id];
    const label = LABELS[id];
    return [id, { id, x, y, label, rx: Math.round(label.length * 4.4 + 22) }];
  }),
) as Record<NodeId, MapNode>;

/** The tunnels. Every chamber is reachable from the desk. */
export const EDGES: [NodeId, NodeId][] = [
  ["desk", "counter"],
  ["desk", "parcels"],
  ["desk", "rates"],
  ["parcels", "counter"],
  ["counter", "stamps"],
  ["counter", "rates"],
  ["rates", "staff"],
  ["stamps", "credits"],
  ["credits", "staff"],
  ["counter", "surface"],
];

function neighbours(id: NodeId): NodeId[] {
  const out: NodeId[] = [];
  for (const [a, b] of EDGES) {
    if (a === id) out.push(b);
    else if (b === id) out.push(a);
  }
  return out;
}

/** Shortest route through the tunnels, as the list of chambers visited. */
export function routeBetween(from: NodeId, to: NodeId): NodeId[] {
  if (from === to) return [from];
  const prev = new Map<NodeId, NodeId>();
  const seen = new Set<NodeId>([from]);
  const queue: NodeId[] = [from];
  while (queue.length) {
    const cur = queue.shift() as NodeId;
    for (const next of neighbours(cur)) {
      if (seen.has(next)) continue;
      seen.add(next);
      prev.set(next, cur);
      if (next === to) {
        const path: NodeId[] = [to];
        let at: NodeId = to;
        while (prev.has(at)) {
          at = prev.get(at) as NodeId;
          path.unshift(at);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return [from];
}

/**
 * The route a letter takes from the dead letter desk to a page. Going home
 * (the front counter) carries on up the shaft to the surface.
 */
export function routeToPage(to: SectionId): NodeId[] {
  const route = routeBetween("desk", to);
  return to === "counter" ? [...route, "surface"] : route;
}

/** A gently bowed control point, the same whichever way the tunnel is walked. */
function control(a: NodeId, b: NodeId) {
  const [p, q] = a < b ? [a, b] : [b, a];
  const A = NODES[p];
  const B = NODES[q];
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const bow = (hashString(`${p}-${q}`) % 2 ? 1 : -1) * Math.min(28, len * 0.13);
  return { x: (A.x + B.x) / 2 + (-dy / len) * bow, y: (A.y + B.y) / 2 + (dx / len) * bow };
}

const fix = (n: number) => Math.round(n * 10) / 10;

/** SVG path for one tunnel. */
export function tunnelPath(a: NodeId, b: NodeId): string {
  const A = NODES[a];
  const B = NODES[b];
  const c = control(a, b);
  return `M${A.x} ${A.y} Q${fix(c.x)} ${fix(c.y)} ${B.x} ${B.y}`;
}

/** SVG path that follows a route along the very same tunnels. */
export function routePath(ids: NodeId[]): string {
  const first = NODES[ids[0]];
  let d = `M${first.x} ${first.y}`;
  for (let i = 1; i < ids.length; i++) {
    const c = control(ids[i - 1], ids[i]);
    const to = NODES[ids[i]];
    d += ` Q${fix(c.x)} ${fix(c.y)} ${to.x} ${to.y}`;
  }
  return d;
}

/** The route in words, for people who can't see the drawing. */
export function describeRoute(ids: NodeId[]): string {
  const stops = ids.filter((id) => id !== "surface").map((id) => NODES[id].label);
  const text = stops.join(", then ");
  return ids[ids.length - 1] === "surface" ? `${text}, then up the shaft to the surface` : text;
}
