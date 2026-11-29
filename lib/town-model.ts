import { SECTION_BY_ID, isSectionId, type SectionId } from "./sections";

/**
 * The visitor's own mohalla: every address they have lost, kept in their
 * browser. Pure functions only (parse, validate, update), so they are unit
 * tested without a browser. Storage lives in lib/town.ts.
 *
 * Privacy: only the cleaned path of the broken address is stored (no host, no
 * query string), at most 24 of them, and nothing is sent anywhere unless the
 * visitor asks for a postcard.
 */
export interface TownEntry {
  /** The lost address, as a cleaned path. */
  a: string;
  /** When it was first lost, ms since the epoch. */
  t: number;
  /** The house the letter was handed to, if it was delivered. */
  to?: SectionId;
  /** Houses knocked on while looking for it. */
  k?: SectionId[];
}

export const TOWN_LIMIT = 24;
export const ADDRESS_LIMIT = 80;
const VERSION = 1;

export function sameAddress(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

function cleanEntry(raw: unknown): TownEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.a !== "string" || r.a.length < 1 || r.a.length > ADDRESS_LIMIT) return null;
  if (typeof r.t !== "number" || !Number.isFinite(r.t)) return null;
  const entry: TownEntry = { a: r.a, t: r.t };
  if (isSectionId(r.to)) entry.to = r.to;
  if (Array.isArray(r.k)) {
    const ks = Array.from(new Set(r.k.filter(isSectionId)));
    if (ks.length) entry.k = ks;
  }
  return entry;
}

/** Parses stored text. Anything wrong with it (corrupt, old version, hand-edited) yields an empty mohalla. */
export function parseTown(raw: string | null): TownEntry[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as { v?: number; e?: unknown };
    if (!data || data.v !== VERSION || !Array.isArray(data.e)) return [];
    return data.e.map(cleanEntry).filter((e): e is TownEntry => e !== null).slice(0, TOWN_LIMIT);
  } catch {
    return [];
  }
}

export function serializeTown(entries: TownEntry[]): string {
  return JSON.stringify({ v: VERSION, e: entries.slice(0, TOWN_LIMIT) });
}

/** Records a lost address: new addresses go to the front; a repeat keeps its history and moves to the front. */
export function upsertLost(entries: TownEntry[], address: string, now: number): TownEntry[] {
  const a = address.slice(0, ADDRESS_LIMIT);
  const existing = entries.find((e) => sameAddress(e.a, a));
  const entry: TownEntry = existing ? { ...existing } : { a, t: now };
  const rest = entries.filter((e) => e !== existing);
  return [entry, ...rest].slice(0, TOWN_LIMIT);
}

export function addKnock(entries: TownEntry[], address: string, id: SectionId): TownEntry[] {
  return entries.map((e) =>
    sameAddress(e.a, address) ? { ...e, k: Array.from(new Set([...(e.k ?? []), id])) } : e,
  );
}

export function setDelivered(entries: TownEntry[], address: string, id: SectionId): TownEntry[] {
  return entries.map((e) => (sameAddress(e.a, address) ? { ...e, to: id } : e));
}

/** Every house the visitor has ever knocked on, on any lost address. */
export function knownIds(entries: TownEntry[]): Set<SectionId> {
  const out = new Set<SectionId>();
  for (const e of entries) for (const id of e.k ?? []) if (Object.hasOwn(SECTION_BY_ID, id)) out.add(id);
  return out;
}

/** The other addresses to show as ghost houses: most recent first, never the current one. */
export function ghostsFor(entries: TownEntry[], current: string, max = 6): TownEntry[] {
  return entries.filter((e) => !sameAddress(e.a, current)).slice(0, max);
}
