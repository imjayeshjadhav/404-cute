"use client";

import { STAFF, decimalHour, formatHour, hoursUntilChange, onDuty } from "@/lib/data/staff";
import { useNow } from "@/lib/hooks";
import { Character } from "@/components/art/Cast";

/**
 * The staff and the rota. The board reads the visitor's own clock: whoever is
 * on shift is awake at the counter, and everyone else is asleep. Before the
 * clock is read (server render, first paint) everyone is shown awake and the
 * summary says it is still checking.
 */
export function ShiftRota() {
  const now = useNow(30_000);
  const ready = now > 0;
  const date = new Date(now);
  const hour = ready ? decimalHour(date) : 0;
  const on = STAFF.filter((p) => onDuty(p, hour));
  const off = STAFF.filter((p) => !onDuty(p, hour));
  const names = (list: typeof STAFF) => list.map((p) => p.name).join(" and ");
  const clock = ready ? date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div>
      <p className="font-hand text-2xl text-ink" aria-live="polite" data-rota-summary>
        {ready
          ? `It is ${clock} where you are. ${names(on)} ${on.length === 1 ? "is" : "are"} on shift${off.length ? `; ${names(off)} ${off.length === 1 ? "is" : "are"} asleep` : ""}.`
          : "Checking your clock..."}
      </p>

      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
        {STAFF.map((p) => {
          const awake = !ready || onDuty(p, hour);
          return (
            <li key={p.id} className="text-center" data-person={p.id} data-awake={awake}>
              <div className={`mx-auto w-28 transition-opacity duration-500 sm:w-32 ${awake ? "" : "opacity-70"}`}>
                <Character animal={p.animal} asleep={!awake} title={`${p.name}, ${p.animal}, ${awake ? "awake" : "asleep"}`} />
              </div>
              <p className="mt-2 font-[family-name:var(--font-display)] text-2xl text-soil-deep">{p.name}</p>
              <p className="font-bold">{ready ? (awake ? "On shift" : "Asleep") : " "}</p>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="rota-title" className="paper mt-10 rounded-3xl p-5 sm:p-8">
        <h2 id="rota-title" className="text-3xl text-soil-deep">
          The rota
        </h2>
        <p className="mt-1 text-pencil">A day in your local time. The red line is now.</p>
        <div className="mt-5 overflow-x-auto">
          <div className="min-w-[36rem]">
            <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 text-xs text-pencil" aria-hidden="true">
              <span />
              <div className="relative grid grid-cols-24">
                {Array.from({ length: 24 }, (_, h) => (
                  <span key={h} className="text-center">
                    {h % 3 === 0 ? String(h).padStart(2, "0") : ""}
                  </span>
                ))}
              </div>
            </div>
            <ul className="mt-1 space-y-2">
              {STAFF.map((p) => (
                <li key={p.id} className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-x-3">
                  <div>
                    <p className="font-bold leading-tight">{p.name}</p>
                    <p className="text-xs text-pencil">
                      {formatHour(p.start)} to {formatHour(p.end)}
                    </p>
                  </div>
                  <div className="relative">
                    <div className="grid h-7 grid-cols-24 overflow-hidden rounded-md border-2 border-soil-deep/60 bg-cream" aria-hidden="true">
                      {Array.from({ length: 24 }, (_, h) => (
                        <span key={h} className={onDuty(p, h) ? "bg-ink/80" : ""} />
                      ))}
                    </div>
                    {ready && <span className="absolute -bottom-1 -top-1 w-0.5 bg-airmail" style={{ left: `${(hour / 24) * 100}%` }} aria-hidden="true" />}
                    <span className="sr-only">
                      {p.name} works from {formatHour(p.start)} to {formatHour(p.end)}.
                      {ready ? ` ${onDuty(p, hour) ? "On shift now" : "Off shift now"}; changes in ${Math.round(hoursUntilChange(p, hour))} hours.` : ""}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {STAFF.map((p) => (
          <li key={p.id} className="max-w-xl">
            <h3 className="text-2xl text-soil-deep">{p.name}</h3>
            <p className="font-hand text-xl text-ink">{p.role}</p>
            <p className="mt-1">{p.bio}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
