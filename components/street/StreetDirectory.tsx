import Link from "next/link";
import { SECTION_BY_ID } from "@/lib/sections";
import { formatPin } from "@/lib/sorter";
import type { StreetPlan } from "@/lib/street/plan";

/**
 * The gali as plain text: a numbered directory of every door. It is rendered
 * by the server, so it is there without JavaScript, for screen readers, and for
 * anyone who would rather not walk the lane.
 */
export function StreetDirectory({ plan }: { plan: StreetPlan }) {
  return (
    <section aria-labelledby="directory-title" className="paper rounded-2xl p-5 sm:p-7" data-directory>
      <h2 id="directory-title" className="text-2xl text-soil-deep sm:text-3xl">
        The gali, as a directory
      </h2>
      <p className="mt-1 max-w-2xl text-pencil">
        The same lane, in words. Every house is a real page you can open; the plots are the parts of your address that do not exist.
      </p>
      <ol className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
        {plan.houses.map((h) => {
          if (h.type === "lot" && h.lot) {
            const text = h.lot.collapsed
              ? `${h.lot.collapsed} more empty plots between here and your letter's door.`
              : h.lot.letterDoor
                ? `Your letter's door, ${h.lot.prefix}. No page lives here. PIN ${formatPin(plan.pin)}.`
                : `An empty plot at ${h.lot.prefix}. This part of the address is not a page on this site.`;
            return (
              <li key={h.id} className="flex gap-3">
                <span className="mt-0.5 grid h-7 min-w-7 place-items-center rounded-md border-2 border-dashed border-ink px-1 text-sm font-bold">{h.plate}</span>
                <span>{text}</span>
              </li>
            );
          }
          const s = h.sectionId ? SECTION_BY_ID[h.sectionId] : null;
          if (!s) return null;
          const isDest = plan.destination.confident && plan.destination.sectionId === s.id;
          return (
            <li key={h.id} className="flex gap-3">
              <span className="mt-0.5 grid h-7 min-w-7 place-items-center rounded-md border-2 border-soil-deep bg-cream px-1 text-sm font-bold">{h.plate}</span>
              <span>
                <Link href={s.href} className="link-pencil font-bold">
                  {s.label}
                </Link>
                {isDest && <span className="font-hand text-lg text-ink"> (the nearest house to your address)</span>}
                <br />
                <span className="text-pencil">{s.blurb}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
