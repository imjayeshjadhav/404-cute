import { Character } from "@/components/art/Cast";
import { PERSON } from "@/lib/shift";
import type { StaffId } from "@/lib/journey-model";

/** One of the four staff, awake or asleep. Decorative unless given a title. */
export function StaffFace({ id, asleep = false, className = "", title }: { id: StaffId; asleep?: boolean; className?: string; title?: string }) {
  return <Character animal={PERSON[id].animal} asleep={asleep} className={className} title={title} />;
}
