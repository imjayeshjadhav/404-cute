/** The seed packets on the shelf at /parcels. The page renders these; the gali (the 404 page) quotes them. */
export interface Packet {
  id: string;
  name: string;
  note: string;
  /** Price in annas (sixteen annas make one rupee). */
  price: number;
  /** Packet colour. Dark enough to read as text on butter paper. */
  colour: string;
  sow: string;
  /** Flower (or fruit) colour once it blooms. */
  bloom: string;
}

export const PACKETS: Packet[] = [
  { id: "marigold", name: "Marigold (genda)", note: "Orange, loud and perfect for doorway garlands.", price: 2, colour: "#9a4f00", sow: "Sow by the doorstep", bloom: "#e8a33d" },
  { id: "tulsi", name: "Tulsi (holy basil)", note: "Grows by every door on the gali. Smells like a good morning.", price: 1, colour: "#256b3e", sow: "Sow in a clay pot", bloom: "#cfe8d5" },
  { id: "curry-leaf", name: "Curry leaf (kadi patta)", note: "Every kitchen on the lane borrows a sprig. Please share.", price: 2, colour: "#1f5d36", sow: "Sow in a big pot", bloom: "#fff6d6" },
  { id: "green-chilli", name: "Green chilli (hari mirchi)", note: "Small, loud, and not for the shy.", price: 1, colour: "#a8173b", sow: "Sow in the sun", bloom: "#c21e46" },
  { id: "mogra", name: "Mogra jasmine", note: "Opens after dark and perfumes the whole lane.", price: 3, colour: "#2f4d8f", sow: "Sow at dusk", bloom: "#fffdf3" },
  { id: "greenhouse-tomato", name: "Old greenhouse tomato (tamatar)", note: "Recovered from a dead letter. Very determined.", price: 4, colour: "#8c2a1c", sow: "Sow under glass", bloom: "#e8553d" },
];

export const PACKET_BY_ID: Record<string, Packet> = Object.fromEntries(PACKETS.map((p) => [p.id, p]));

/** 0 seed in the soil, 1 sprout, 2 leaves, 3 bloom. Driven by real elapsed time. */
export type Growth = 0 | 1 | 2 | 3;
export const GROWTH_AT_MS = [0, 6_000, 18_000, 40_000] as const;
export const GROWTH_NAMES = ["a seed in the soil", "sprouting", "in leaf", "in bloom"] as const;

export function growthStage(ageMs: number): Growth {
  if (!Number.isFinite(ageMs) || ageMs < 0) return 0;
  if (ageMs >= GROWTH_AT_MS[3]) return 3;
  if (ageMs >= GROWTH_AT_MS[2]) return 2;
  if (ageMs >= GROWTH_AT_MS[1]) return 1;
  return 0;
}
