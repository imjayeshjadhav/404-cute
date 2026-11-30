import { SECTIONS, SECTION_BY_ID, pageMentions, type SectionId } from "../sections";
import { cleanAddress, formatPin, hashString, pinCode, sortLetter } from "../sorter";
import type { TownEntry } from "../town-model";
import { isGreenhouseAddress } from "../journey-model";
import { classifySegments, extensionOf, patternKinds, primaryKind, splitPath, type AddressKind, type SegmentKind } from "./kinds";
import { specFor, specForAddress, specForSection, type HouseSpec } from "./house";

/**
 * The street engine. Given the address a visitor asked for, it lays out the
 * gali (lane) that address would have lived on:
 *
 *  - every real page is a house, kept in alphabetical order like real house
 *    numbers, with the front counter at the corner;
 *  - each path segment that does not exist becomes a vacant plot, and the last
 *    one is the letter's own door;
 *  - if the address starts with a real page (/parcels/oops) the missing part
 *    is the back garden of that real house;
 *  - the nearest real page is found from the words in the address, spelling
 *    mistakes and capital letters, and the page's own text is quoted as proof.
 *
 * Pure and deterministic: the same address always yields the same gali, and
 * nothing here touches the DOM, the network or a random number generator.
 */
export type HouseType = "counter" | "real" | "lot" | "ghost";

export interface PlanHouse {
  id: string;
  type: HouseType;
  sectionId?: SectionId;
  /** The name on the door. */
  label: string;
  /** House number on the plate. */
  plate: string;
  spec: HouseSpec;
  lot?: {
    kind: SegmentKind;
    /** The path up to and including this segment, e.g. "/letters". */
    prefix: string;
    letterDoor: boolean;
    /** True when this plot is in the back garden of a real house. */
    garden: boolean;
    ext?: string;
    /** For the "... N more" plot: how many segments it stands for. */
    collapsed?: number;
    /** The story's finale: on the Old Greenhouse's new address, the letter's door is the greenhouse itself. */
    greenhouse?: boolean;
  };
  ghost?: { address: string; t: number; to?: SectionId };
}

export type Basis = "case" | "parent" | "text" | "keyword" | "typo" | "none";

export interface Destination {
  sectionId: SectionId;
  /** House id of the destination. */
  houseId: string;
  /** True when we have a real reason; false means "any house will do". */
  confident: boolean;
  basis: Basis;
  /** The word from the address that matched. */
  word?: string;
  /** A string that really appears on the destination page, proving the match. */
  evidence?: string;
}

export interface StreetPlan {
  address: string;
  pin: string;
  segments: string[];
  kinds: AddressKind[];
  primary: AddressKind;
  houses: PlanHouse[];
  lostIndex: number;
  destination: Destination;
  /** Deterministic look of this particular gali. */
  sky: number;
  ground: number;
  seed: number;
  /** How many segments are hidden behind the "... more" plot (0 when none). */
  collapsed: number;
  /** Closest real pages by similarity, best first (only pages that scored). */
  ranking: { sectionId: SectionId; score: number }[];
  /** True on the Old Greenhouse's new address (the story's finale): its door takes the letter. */
  greenhouse: boolean;
}

const MAX_LOTS = 4;
const routeKey = (href: string) => href.slice(1).toLowerCase();

function realRoutes() {
  return SECTIONS.filter((s) => s.id !== "counter");
}

function sortedReal() {
  return [...realRoutes()].sort((a, b) => routeKey(a.href).localeCompare(routeKey(b.href)));
}

function destinationFor(address: string, segments: string[], realFirst: SectionId | null): Destination {
  const first = segments[0] ?? "";
  const lower = first.toLowerCase();
  const outcome = sortLetter(address);

  // 1. Same address, different capitals: the house exists.
  const caseHit = realRoutes().find((s) => routeKey(s.href) === lower && first !== lower);
  if (caseHit && segments.length === 1) {
    return { sectionId: caseHit.id, houseId: caseHit.id, confident: true, basis: "case", word: first };
  }
  // 2. A real parent: the page exists, only what is inside it does not.
  if (realFirst) {
    return { sectionId: realFirst, houseId: realFirst, confident: true, basis: "parent", word: first };
  }
  // 3. The words in the address, and what the real pages say.
  if (outcome.confident && outcome.best.reason) {
    const section = SECTION_BY_ID[outcome.best.id];
    const { word, kind } = outcome.best.reason;
    const evidence = pageMentions(section, word) ?? undefined;
    const basis: Basis = kind === "close" ? "typo" : evidence ? "text" : "keyword";
    return { sectionId: section.id, houseId: section.id, confident: true, basis, word, evidence };
  }
  // 4. Nothing to go on: the front counter takes it, and the visitor can choose any house.
  return { sectionId: "counter", houseId: "counter", confident: false, basis: "none" };
}

/** Lays out the gali for an address. */
export function buildStreet(rawPath: string): StreetPlan {
  const address = cleanAddress(rawPath);
  const segments = splitPath(address);
  const segKinds = classifySegments(segments);
  const seed = hashString(address.toLowerCase());
  const greenhouse = isGreenhouseAddress(address);

  const sortedRoutes = sortedReal();
  const firstLower = (segments[0] ?? "").toLowerCase();
  const realFirstSection = sortedRoutes.find((s) => routeKey(s.href) === firstLower) ?? null;
  const realFirst = realFirstSection ? realFirstSection.id : null;

  // Address kinds
  const kinds = patternKinds(segments, segKinds);
  const caseVariant = realFirstSection !== null && segments[0] !== firstLower;
  if (caseVariant) kinds.push("case");
  if (realFirst && segments.length > 1) kinds.push("nested");
  const outcome = sortLetter(address);
  if (outcome.confident && outcome.best.reason?.kind === "close" && !realFirst) kinds.push("typo");
  const primary = primaryKind(kinds);

  // The vacant plots: one per segment that is not a real house.
  const startSeg = realFirst ? 1 : 0;
  let lotSegs = segments.slice(startSeg);
  const caseOnly = lotSegs.length === 0;
  if (caseOnly) lotSegs = [segments[0] ?? "(nothing)"];
  const lotsFull = lotSegs.map((seg, i) => {
    const idx = caseOnly ? 0 : startSeg + i;
    return {
      label: seg,
      prefix: caseOnly ? `/${segments[0] ?? ""}` : `/${segments.slice(0, idx + 1).join("/")}`,
      kind: (caseOnly ? "word" : (segKinds[idx] ?? "word")) as SegmentKind,
      ext: extensionOf(seg) ?? undefined,
    };
  });

  let collapsed = 0;
  let lots = lotsFull.map((l, i) => ({ ...l, collapsed: undefined as number | undefined, letterDoor: i === lotsFull.length - 1 }));
  if (lots.length > MAX_LOTS) {
    collapsed = lots.length - (MAX_LOTS - 1);
    lots = [
      lots[0],
      { label: `…${collapsed} more`, prefix: lots[1].prefix, kind: "word", ext: undefined, collapsed, letterDoor: false },
      ...lots.slice(-2),
    ];
    lots[lots.length - 1].letterDoor = true;
  }

  const lotHouse = (l: (typeof lots)[number], i: number): PlanHouse => ({
    id: `lot-${i}`,
    type: "lot",
    label: l.label,
    plate: "",
    spec: specForAddress(`${address}${l.prefix}`),
    lot: {
      kind: l.kind,
      prefix: l.prefix,
      letterDoor: l.letterDoor,
      garden: realFirst !== null,
      ext: l.ext,
      collapsed: l.collapsed,
      ...(greenhouse && l.letterDoor ? { greenhouse: true } : {}),
    },
  });

  // Houses, alphabetical, with the lots inserted where the address would sort.
  const base: PlanHouse[] = [
    { id: "counter", type: "counter", sectionId: "counter", label: SECTION_BY_ID.counter.label, plate: "", spec: specForSection("counter") },
    ...sortedRoutes.map(
      (s): PlanHouse => ({ id: s.id, type: "real", sectionId: s.id, label: s.label, plate: "", spec: specForSection(s.id) }),
    ),
  ];
  let insertAt: number;
  if (realFirst) {
    insertAt = base.findIndex((h) => h.sectionId === realFirst) + 1;
  } else {
    const i = sortedRoutes.findIndex((s) => routeKey(s.href).localeCompare(firstLower) > 0);
    insertAt = 1 + (i === -1 ? sortedRoutes.length : i);
  }
  const lotHouses = lots.map(lotHouse);
  const houses = [...base.slice(0, insertAt), ...lotHouses, ...base.slice(insertAt)].map((h, i) => ({ ...h, plate: String(i + 1) }));
  const lostIndex = houses.findIndex((h) => h.type === "lot" && h.lot?.letterDoor);

  const destination = destinationFor(address, segments, realFirst);
  const ranking = outcome.ranking.filter((r) => r.score > 0).slice(0, 3).map((r) => ({ sectionId: r.id, score: r.score }));

  return {
    address,
    pin: greenhouse ? "404007" : pinCode(address),
    segments,
    kinds: kinds.length ? kinds : ["plain"],
    primary,
    houses,
    lostIndex,
    destination,
    sky: seed % 4,
    ground: (seed >>> 3) % 3,
    seed,
    collapsed,
    ranking,
    greenhouse,
  };
}

/** Houses for the addresses the visitor lost before, drawn at the far end of the gali. */
export function ghostHouses(entries: TownEntry[], startNumber: number): PlanHouse[] {
  return entries.map((e, i) => ({
    id: `ghost-${i}`,
    type: "ghost" as const,
    label: e.a,
    plate: String(startNumber + i),
    spec: specForAddress(e.a),
    ghost: { address: e.a, t: e.t, to: e.to },
  }));
}

export function withGhosts(plan: StreetPlan, entries: TownEntry[]): PlanHouse[] {
  return [...plan.houses, ...ghostHouses(entries, plan.houses.length + 1)];
}

/** How many doors lie between two houses, and which way to walk. */
export function doorsBetween(houses: PlanHouse[], fromId: string, toId: string): { count: number; dir: "left" | "right" | "here" } {
  const a = houses.findIndex((h) => h.id === fromId);
  const b = houses.findIndex((h) => h.id === toId);
  if (a < 0 || b < 0 || a === b) return { count: 0, dir: "here" };
  return { count: Math.abs(b - a), dir: b > a ? "right" : "left" };
}

/** The gali in words: what a screen reader, a text browser, or a visitor without JavaScript gets. */
export function describePlan(plan: StreetPlan): string[] {
  const lines: string[] = [];
  plan.houses.forEach((h) => {
    if (h.type === "lot" && h.lot) {
      if (h.lot.collapsed) lines.push(`Number ${h.plate}: ${h.lot.collapsed} more empty plots between here and your letter's door.`);
      else if (h.lot.letterDoor) lines.push(`Number ${h.plate}: your letter's door, ${h.lot.prefix}. No page lives here (PIN ${formatPin(plan.pin)}).`);
      else lines.push(`Number ${h.plate}: ${h.lot.prefix}. Nobody has lived here; this part of the address does not exist on this site.`);
    } else if (h.sectionId) {
      const s = SECTION_BY_ID[h.sectionId];
      lines.push(`Number ${h.plate}: ${s.label}. ${s.blurb}`);
    }
  });
  return lines;
}

export { formatPin, specFor };
