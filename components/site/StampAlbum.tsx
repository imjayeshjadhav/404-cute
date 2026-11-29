"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_LOST_PATH } from "@/lib/sections";
import { STAMPS, clearStamps, getStamps, onStampsChange, type StampId } from "@/lib/keepsakes";
import { Stamp } from "@/components/art/Stamp";

export function StampAlbum() {
  const [owned, setOwned] = useState<StampId[] | null>(null);

  useEffect(() => {
    const sync = () => setOwned(getStamps());
    sync();
    return onStampsChange(sync);
  }, []);

  const count = owned?.length ?? 0;

  return (
    <section className="mt-14" aria-labelledby="album-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="album-title" className="text-3xl text-soil-deep">
          {owned === null ? "Opening the album..." : `${count} of ${STAMPS.length} stamps collected`}
        </h2>
        {count > 0 && (
          <button type="button" className="btn btn-paper btn-small" onClick={clearStamps}>
            Start a fresh album
          </button>
        )}
      </div>

      <ul className="wood mt-6 grid grid-cols-2 gap-3 rounded-[1.75rem] p-3 sm:grid-cols-4 sm:gap-6 sm:p-8">
        {STAMPS.map((s, i) => {
          const has = owned?.includes(s.id);
          return (
            <li key={s.id} className="flex flex-col items-center rounded-2xl bg-[#fffaf0] p-3 text-center sm:p-4 shadow-[inset_0_2px_8px_rgb(59_39_28/0.25)]">
              <div className="grid h-40 place-items-center">
                {has ? (
                  <Stamp
                    width={76}
                    colour={s.colour}
                    motif={s.motif}
                    value={s.value}
                    tilt={i % 2 ? 5 : -5}
                    className="anim-thunk"
                    label={`${s.name} stamp`}
                  />
                ) : (
                  <div
                    className="grid h-28 w-20 place-items-center rounded-sm border-2 border-dashed border-soil/40 text-soil/50"
                    aria-hidden="true"
                  >
                    <span className="font-hand text-4xl">?</span>
                  </div>
                )}
              </div>
              <p className="mt-3 font-bold">{has ? s.name : "Empty corner"}</p>
              <p className="mt-1 text-sm text-pencil">{s.how}</p>
            </li>
          );
        })}
      </ul>

      {owned !== null && count < STAMPS.length && (
        <p className="mt-8 text-lg">
          {count === 0 ? "The album is empty for now. " : "A few corners are still empty. "}
          <Link prefetch={false} href={DEMO_LOST_PATH} className="link-pencil">
            Help Marlo sort a lost letter
          </Link>{" "}
          to earn the next one.
        </p>
      )}
    </section>
  );
}
