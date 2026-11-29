/**
 * The price list on Veena's brass balance (tarazu) at /rates.
 * Prices are in annas (sixteen annas make one rupee); weights are in tolas.
 */
export interface RateItem {
  id: string;
  name: string;
  /** Weight of one, in tolas. */
  tolas: number;
  /** Price of one, in annas. */
  annas: number;
  note: string;
  /** If set, the post office will not carry it, and this is why. */
  refused?: string;
}

export const RATES: RateItem[] = [
  { id: "postcard", name: "Postcard", tolas: 1, annas: 1, note: "Lighter than a moth." },
  { id: "inland-letter", name: "Inland letter", tolas: 2, annas: 2, note: "One folded sheet, sealed with a lick." },
  { id: "speed-parcel", name: "Speed parcel", tolas: 8, annas: 5, note: "Fits in a tiffin box." },
  { id: "seed-packet", name: "Seed packet", tolas: 1, annas: 1, note: "Any, if it rattles nicely." },
  { id: "moved-letter", name: "Letter to a page that moved", tolas: 0, annas: 0, note: "Always free. It isn't the page's fault the address changed." },
  { id: "live-gecko", name: "Anything with a live gecko inside", tolas: 3, annas: 0, note: "Sticks to the ceiling.", refused: "Veena refuses anything that wriggles, scuttles or sticks to the ceiling." },
];

export const RATE_BY_ID: Record<string, RateItem> = Object.fromEntries(RATES.map((r) => [r.id, r]));

/** The tube takes at most this many tolas in one parcel. */
export const MAX_TOLAS = 20;
/** Extra charge, in annas, for arrival by next dusk. Applies to any parcel that is not free. */
export const EXPRESS_FEE = 2;
export const MAX_QTY = 20;
export const ANNAS_PER_RUPEE = 16;

export interface QuoteLine {
  id: string;
  qty: number;
}

export interface Quote {
  ok: boolean;
  tolas: number;
  annas: number;
  express: boolean;
  lines: { item: RateItem; qty: number; annas: number }[];
  problems: string[];
}

/** Prices a parcel. Pure, so the page and the tests share one set of rules. */
export function quote(lines: QuoteLine[], express = false): Quote {
  const problems: string[] = [];
  const priced: Quote["lines"] = [];
  let tolas = 0;
  let annas = 0;

  for (const line of lines) {
    const item = Object.hasOwn(RATE_BY_ID, line.id) ? RATE_BY_ID[line.id] : undefined;
    if (!item) {
      problems.push(`Veena has never heard of "${String(line.id).slice(0, 30)}".`);
      continue;
    }
    const qty = Math.trunc(line.qty);
    if (!Number.isFinite(qty) || qty < 0 || qty > MAX_QTY) {
      problems.push(`${item.name}: choose between 0 and ${MAX_QTY}.`);
      continue;
    }
    if (qty === 0) continue;
    if (item.refused) {
      problems.push(`${item.name}: ${item.refused}`);
      continue;
    }
    tolas += item.tolas * qty;
    annas += item.annas * qty;
    priced.push({ item, qty, annas: item.annas * qty });
  }

  if (tolas > MAX_TOLAS) {
    problems.push(`${tolas} tolas is too heavy for the tube (the limit is ${MAX_TOLAS}). Split it into two parcels.`);
  }
  const fee = express && annas > 0 ? EXPRESS_FEE : 0;
  annas += fee;

  return { ok: problems.length === 0, tolas, annas, express: fee > 0, lines: priced, problems };
}

/** "1 rupee 3 annas", "5 annas", "free". */
export function formatAnnas(annas: number): string {
  if (annas <= 0) return "free";
  const rupees = Math.floor(annas / ANNAS_PER_RUPEE);
  const rest = annas % ANNAS_PER_RUPEE;
  const parts: string[] = [];
  if (rupees) parts.push(`${rupees} ${rupees === 1 ? "rupee" : "rupees"}`);
  if (rest) parts.push(`${rest} ${rest === 1 ? "anna" : "annas"}`);
  return parts.join(" ");
}
