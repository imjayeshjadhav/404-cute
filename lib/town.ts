import { readKey, removeKey, writeKey } from "./store";
import { addKnock, parseTown, serializeTown, setDelivered, upsertLost, type TownEntry } from "./town-model";
import type { SectionId } from "./sections";

/** Browser storage for the visitor's mohalla. The primary experience never depends on it. */
export const TOWN_KEY = "chhotadakghar.mohalla";

export function loadTown(): TownEntry[] {
  return parseTown(readKey(TOWN_KEY));
}

function save(entries: TownEntry[]) {
  writeKey(TOWN_KEY, serializeTown(entries));
}

export function recordLost(address: string) {
  const current = loadTown();
  // Already first? Nothing to write (keeps repeated renders from churning storage).
  if (current[0] && current[0].a.toLowerCase() === address.slice(0, 80).toLowerCase()) return;
  save(upsertLost(current, address, Date.now()));
}

export function recordKnock(address: string, id: SectionId) {
  const next = addKnock(loadTown(), address, id);
  save(next);
}

export function recordDelivery(address: string, id: SectionId) {
  save(setDelivered(loadTown(), address, id));
}

export function clearTown() {
  removeKey(TOWN_KEY);
}
