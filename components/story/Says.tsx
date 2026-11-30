"use client";

import type { ReactNode } from "react";
import type { StaffId } from "@/lib/journey-model";
import { useHour } from "@/lib/hooks";
import { whoIsOn } from "@/lib/shift";
import { NAME } from "@/lib/story";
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
