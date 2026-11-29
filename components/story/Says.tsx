"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { PageId, StaffId } from "@/lib/journey-model";
import { useHour, useStory } from "@/lib/hooks";
import { whoIsOn } from "@/lib/shift";
import { NAME, nextAction } from "@/lib/story";
import { StaffFace } from "./StaffFace";

/**
 * A character speaking on the page itself: their face (asleep if off shift,
 * by the visitor's clock) and a line. Used where a page's task happens, so the
 * instructions sit right next to the thing to do.
 */
export function Says({ who, children, className = "", note = false }: { who: StaffId; children: ReactNode; className?: string; note?: boolean }) {
  const hour = useHour();
  const asleep = hour >= 0 && !whoIsOn(hour).includes(who);
  return (
    <div className={`says ${className}`} data-says={who}>
      <span className="says-face" aria-hidden="true">
        <StaffFace id={who} asleep={asleep} />
      </span>
      <p className="says-text">
        {note || asleep ? (
          <>
            <span className="text-pencil">{asleep ? `${NAME[who]} is asleep. Note on the desk: ` : `${NAME[who]}'s note: `}</span>
            <span className="font-hand text-lg">{children}</span>
          </>
        ) : (
          <>
            <strong className="text-wine">{NAME[who]}:</strong> {children}
          </>
        )}
      </p>
    </div>
  );
}

/**
 * The "Next" doorway at the bottom of a page: the single next step of the
 * story. Hidden in "just looking around" mode, and when the next step is on
 * this very page (the page itself already says what to do).
 */
export function NextDoor({ page }: { page: PageId }) {
  const j = useStory();
  const next = nextAction(j);
  if (j.quiet || !next) return null;
  const here = (page === "gali" && next.href.startsWith("/letters")) || next.href === pathFor(page);
  if (here) return null;
  return (
    <nav aria-label="Next in the story" className="next-door" data-next-door>
      <span className="next-door-arch" aria-hidden="true" />
      <div>
        <p className="font-hand text-xl text-wine">Next in the story</p>
        <Link href={next.href} prefetch={false} className="btn btn-ink mt-2">
          {next.label}
        </Link>
      </div>
    </nav>
  );
}

function pathFor(page: PageId): string {
  return page === "home" ? "/" : page === "gali" ? "" : `/${page}`;
}
