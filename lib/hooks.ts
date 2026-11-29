"use client";

import { useSyncExternalStore } from "react";
import { getSoundPref, getVisits } from "./keepsakes";
import { readKey, subscribe } from "./store";
import { GARDEN_KEY, parseGarden, type Plant } from "./garden";
import { TOWN_KEY } from "./town";
import { parseTown, type TownEntry } from "./town-model";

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
