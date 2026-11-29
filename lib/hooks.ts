"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { GROWTH_AT_MS } from "./data/parcels";
import { getSoundPref, getVisits } from "./keepsakes";
import { readKey, subscribe } from "./store";
import { GARDEN_KEY, parseGarden, type Plant } from "./garden";
import { TOWN_KEY } from "./town";
import { parseTown, type TownEntry } from "./town-model";
import { EMPTY_JOURNEY, parseJourney, withFacts, type Journey } from "./journey-model";
import { readJourneyRaw } from "./journey";
import type { SectionId } from "./sections";

/**
 * Browser-only state as external stores. The server snapshot is always the
 * "nothing stored" value, so the first client render matches the server HTML,
 * and the real values arrive just after hydration.
 */
const NO_TOWN: TownEntry[] = [];

let townRaw: string | null | undefined;
let townValue: TownEntry[] = NO_TOWN;

function townSnapshot(): TownEntry[] {
  const raw = readKey(TOWN_KEY);
  if (raw !== townRaw) {
    townRaw = raw;
    townValue = parseTown(raw);
  }
  return townValue;
}

export function useTown(): TownEntry[] {
  return useSyncExternalStore(subscribe, townSnapshot, () => NO_TOWN);
}

export function useVisits(): number {
  return useSyncExternalStore(subscribe, getVisits, () => 0);
}

export function useSound(): boolean {
  return useSyncExternalStore(subscribe, getSoundPref, () => false);
}

const NO_GARDEN: Plant[] = [];
let gardenRaw: string | null | undefined;
let gardenValue: Plant[] = NO_GARDEN;

function gardenSnapshot(): Plant[] {
  const raw = readKey(GARDEN_KEY);
  if (raw !== gardenRaw) {
    gardenRaw = raw;
    gardenValue = parseGarden(raw);
  }
  return gardenValue;
}

export function useGarden(): Plant[] {
  return useSyncExternalStore(subscribe, gardenSnapshot, () => NO_GARDEN);
}

/* ---------- the journey (the story game) ---------- */

let journeyRaw: string | null | undefined;
let journeyValue: Journey = EMPTY_JOURNEY;

function journeySnapshot(): Journey {
  const raw = readJourneyRaw();
  if (raw !== journeyRaw) {
    journeyRaw = raw;
    journeyValue = parseJourney(raw);
  }
  return journeyValue;
}

export function useJourney(): Journey {
  return useSyncExternalStore(subscribe, journeySnapshot, () => EMPTY_JOURNEY);
}

/**
 * The first letter delivered in the gali, as a small stable string ("time|section"),
 * so the guide only re-renders when a delivery happens, not on every knock.
 */
function deliverySnapshot(): string {
  const d = parseTown(readKey(TOWN_KEY))
    .filter((e) => e.to)
    .sort((a, b) => a.t - b.t)[0];
  return d ? `${d.t}|${d.to}` : "";
}
export function useFirstDelivery(): { t: number; to: SectionId } | undefined {
  const key = useSyncExternalStore(subscribe, deliverySnapshot, () => "");
  if (!key) return undefined;
  const [t, to] = key.split("|");
  return { t: Number(t), to: to as SectionId };
}

/** When the Old greenhouse tomato was planted (0 if it isn't in the planter). */
function tomatoSnapshot(): number {
  return parseGarden(readKey(GARDEN_KEY)).find((p) => p.p === "greenhouse-tomato")?.t ?? 0;
}
export function useTomatoPlantedAt(): number {
  return useSyncExternalStore(subscribe, tomatoSnapshot, () => 0);
}

/**
 * The visitor's local hour (0-23), or -1 before hydration. Checked once a minute;
 * components only re-render when the hour actually changes (a shift change).
 */
export function useHour(): number {
  return useSyncExternalStore(
    (cb) => {
      const id = window.setInterval(cb, 60_000);
      return () => window.clearInterval(id);
    },
    () => new Date().getHours(),
    () => -1,
  );
}

/** The journey as the game sees it: stored tasks plus what the gali and the planter already know. */
export function useStory(): Journey {
  const stored = useJourney();
  const delivery = useFirstDelivery();
  const tomato = useTomatoPlantedAt();
  const [mountedAt] = useState(() => Date.now());
  const dT = delivery?.t;
  const dTo = delivery?.to;
  return useMemo(
    () => withFacts(stored, { delivery: dT && dTo ? { t: dT, to: dTo } : undefined, tomatoPlantedAt: tomato || undefined, now: mountedAt }),
    [stored, dT, dTo, tomato, mountedAt],
  );
}

const nowBySecond = () => Math.floor(Date.now() / 1000) * 1000;

/**
 * The planter's clock. Ticks once a second only while a plant is still growing,
 * then stops by itself: a planter in full bloom costs nothing.
 */
export function useGardenClock(plants: Plant[]): number {
  const subscribe = useCallback(
    (cb: () => void) => {
      const done = Math.max(0, ...plants.map((p) => p.t)) + GROWTH_AT_MS[3];
      if (Date.now() >= done) return () => {};
      const id = window.setInterval(() => {
        cb();
        if (Date.now() >= done) window.clearInterval(id);
      }, 1000);
      return () => window.clearInterval(id);
    },
    [plants],
  );
  return useSyncExternalStore(subscribe, nowBySecond, () => 0);
}

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

/** True when the visitor asked their system for less motion. Follows changes live. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCE_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCE_QUERY).matches,
    () => false,
  );
}

/** The current time, ticking every second. Zero on the server and before hydration, so markup matches. */
export function useNow(intervalMs = 1000): number {
  return useSyncExternalStore(
    (cb) => {
      const id = window.setInterval(cb, intervalMs);
      return () => window.clearInterval(id);
    },
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => 0,
  );
}
