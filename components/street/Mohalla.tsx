"use client";

import { useTown } from "@/lib/hooks";
import { TownView } from "./TownView";

/** The mohalla page's body: reads the visitor's own register from this browser. */
export function Mohalla() {
  return <TownView entries={useTown()} />;
}
