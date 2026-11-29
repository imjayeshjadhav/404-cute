import { PACKET_BY_ID } from "./data/parcels";

/**
 * The planter at /parcels: up to four plants, each remembered with the time it
 * was planted, so a plant keeps growing while the visitor is away. Pure
 * functions only; storage is handled by the page.
 */
export interface Plant {
  /** Packet id. */
  p: string;
  /** When it was planted, ms since the epoch. */
  t: number;
}

export const PLANTER_SIZE = 4;
export const GARDEN_KEY = "chhotadakghar.garden";
const VERSION = 1;

export function parseGarden(raw: string | null): Plant[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as { v?: number; p?: unknown };
    if (!data || data.v !== VERSION || !Array.isArray(data.p)) return [];
    return data.p
      .filter((x): x is Plant => !!x && typeof x === "object" && typeof (x as Plant).p === "string" && Object.hasOwn(PACKET_BY_ID, (x as Plant).p) && Number.isFinite((x as Plant).t))
      .map((x) => ({ p: x.p, t: x.t }))
      .slice(0, PLANTER_SIZE);
  } catch {
    return [];
  }
}

export function serializeGarden(plants: Plant[]): string {
  return JSON.stringify({ v: VERSION, p: plants.slice(0, PLANTER_SIZE) });
}

/** Plants a packet. Returns the same garden, unchanged, when the planter is full or the packet is unknown. */
export function plant(plants: Plant[], packetId: string, now: number): { plants: Plant[]; planted: boolean } {
  if (!Object.hasOwn(PACKET_BY_ID, packetId) || plants.length >= PLANTER_SIZE) return { plants, planted: false };
  return { plants: [...plants, { p: packetId, t: now }], planted: true };
}
