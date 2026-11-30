"use client";

import { useTown, useVisits } from "@/lib/hooks";
import { TownTeaser } from "./TownView";

/** From the third visit: your mohalla under the lamps (read from this browser only). */
export function LampTeaser() {
  const town = useTown();
  const visits = useVisits();
  if (!(visits >= 3 || town.length >= 3)) return null;
  return <TownTeaser entries={town} />;
}
