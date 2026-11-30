"use client";

import Link from "next/link";
import { clockTime, shortDate } from "@/lib/format";
import { hasStarted, isDone, type Journey, type TaskId } from "@/lib/journey-model";
import { useStory } from "@/lib/hooks";
import { deliveredToName, nextAction } from "@/lib/story";
import { getLostAgain } from "./Prologue";

function lines(j: Journey): { task: TaskId; item: string; detail: string }[] {
  const out: { task: TaskId; item: string; detail: string }[] = [];
  const add = (task: TaskId, item: string, detail: string) => {
    if (isDone(j, task)) out.push({ task, item, detail });
  };
  add("delivered", "Took the Old Greenhouse's letter down the gali", deliveredToName(j) ? `${deliveredToName(j)} handed it back: moved` : "it had moved");
  add("lane", "Line one: Chameli Gali", "Tanuja's riddle, at Your Mohalla");
  add("house", "Line two: No. 12", "the tomato's label, at Seeds & Parcels");
  add("pin", "Line three: PIN 404 007", "seven tolas on Veena's balance");
  add("addressed", "Wrote the new address on the envelope", "at the front counter");
  add("finished", "Delivered the letter to the Old Greenhouse", "Chameli Gali, No. 12");
  add("secret", "Knocked three times on an empty door", "a note from a former tenant");
  return out.sort((a, b) => (j.done[a.task] ?? 0) - (j.done[b.task] ?? 0));
}

/**
 * The epilogue: a receipt of the visitor's shift, built from their journey
 * (kept in this browser). With no journey yet, it says how to start.
 */
export function ShiftReceipt() {
  const j = useStory();
  const items = lines(j);
  const finished = isDone(j, "finished");
  const next = nextAction(j);
  const first = items.length ? (j.done[items[0].task] ?? 0) : 0;

  return (
    <section className="receipt mx-auto mt-12 max-w-xl" aria-labelledby="shift-title" data-shift-receipt={finished ? "done" : hasStarted(j) ? "partial" : "empty"}>
      <div className="text-center">
        <p className="font-hand text-xl text-ink">Chhota Dak Ghar, Gali No. 404</p>
        <h2 id="shift-title" className="font-[family-name:var(--font-display)] text-2xl text-wine">
          Your shift
        </h2>
        {first > 0 && <p className="text-sm text-pencil">{shortDate(first)}</p>}
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-center">
          No shift yet. Jayesh has a letter nobody can deliver.{" "}
          <Link href="/#prologue" className="link-pencil font-bold">
            Start at the front counter
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-4">
          {items.map((l) => (
            <li key={l.task} className="receipt-line">
              <span className="receipt-item">
                {l.item}
                <span className="block text-sm text-pencil">{l.detail}</span>
              </span>
              <span className="receipt-price">{clockTime(new Date(j.done[l.task] ?? 0))}</span>
            </li>
          ))}
        </ul>
      )}

      {finished ? (
        <div className="mt-5 text-center">
          <p className="font-hand text-2xl text-ink">Shift ended. The chai&rsquo;s gone cold.</p>
          <p className="mt-1">Come back after dark: the staff change shifts, and somebody may have written to you.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn btn-paper btn-small">
              Back to the front counter
            </Link>
            <button type="button" className="btn btn-ink btn-small" onClick={getLostAgain}>
              Get lost again
            </button>
          </div>
        </div>
      ) : (
        items.length > 0 &&
        next && (
          <p className="mt-4 text-center">
            Shift not over yet.{" "}
            <Link href={next.href} prefetch={false} className="link-pencil font-bold">
              Next: {next.label}
            </Link>
          </p>
        )
      )}
    </section>
  );
}
