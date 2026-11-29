import type { Metadata } from "next";
import Link from "next/link";
import dynamic from "next/dynamic";
import { headers } from "next/headers";
import { SECTION_BY_ID } from "@/lib/sections";
import { sortLetter } from "@/lib/sorter";
import { explainGuess } from "@/lib/marlo";
import { PencilUnderline } from "@/components/art/Postmark";
import { BackButton } from "@/components/letter/BackButton";
import { AskMarlo } from "@/components/letter/AskMarlo";

// The interactive counter is code-split, so the rest of the site never
// downloads it. It still renders on the server for a fast first paint.
const SortingCounter = dynamic(() =>
  import("@/components/letter/SortingCounter").then((mod) => mod.SortingCounter),
);

export const metadata: Metadata = {
  title: "Page moved out (404)",
  description: "This page has moved. Marlo at the Underburrow dead letter desk will help you find where it went.",
};

/** Host of the page that sent the visitor here, if the browser told us. */
function senderHost(referer: string | null): string | null {
  if (!referer) return null;
  try {
    const url = new URL(referer);
    return url.hostname.replace(/^www\./, "").slice(0, 60) || null;
  } catch {
    return null;
  }
}

/**
 * Served for every URL that does not match a real page, at any depth,
 * with an HTTP 404 status. The headline, explanation and links below are
 * plain server-rendered HTML: a visitor who skips the game still learns what
 * happened and where to go.
 */
export default async function NotFound() {
  const h = await headers();
  const raw = h.get("x-lost-path") ?? "/";
  const outcome = sortLetter(raw);
  const guess = SECTION_BY_ID[outcome.best.id];
  const suggestHome = !outcome.confident || guess.id === "counter";
  const sender = senderHost(h.get("referer"));

  const hero = {
    top: (
      <div>
        <p className="anim-rise font-hand text-2xl text-ink">Error 404 at the dead letter desk</p>
        <h1 className="anim-rise delay-1 mt-1 max-w-[34rem] text-[2.6rem] text-soil-deep sm:text-6xl">
          This page packed up and moved.
        </h1>
        <PencilUnderline className="mt-3 h-3 w-48 sm:w-72" />
        <p className="anim-rise delay-2 mt-4 max-w-[40rem] text-lg leading-relaxed sm:text-xl">
          You followed a link to{" "}
          <span className="inline-block max-w-full rounded bg-cream px-1.5 align-bottom font-bold text-graphite [overflow-wrap:anywhere]">
            {outcome.address}
          </span>
          , but no page lives at that address any more. Nothing is broken on your side.{" "}
          {suggestHome
            ? "Marlo the mole can't read where it went, so the front counter is the best place to start again."
            : `Marlo the mole has the letter and thinks it belongs in ${guess.label}.`}
        </p>
        {sender && (
          <p className="font-hand mt-2 text-xl text-pencil">
            Postmarked from {sender}. Whoever sent you might like to know.
          </p>
        )}
      </div>
    ),
    actions: (
      <div className="anim-rise delay-3 flex flex-wrap gap-3">
        {suggestHome ? (
          <Link href="/" className="btn btn-ink">
            Back to the front counter
          </Link>
        ) : (
          <>
            <Link href={guess.href} className="btn btn-ink">
              Go to {guess.label}
            </Link>
            <Link href="/" className="btn btn-paper">
              Back to the front counter
            </Link>
          </>
        )}
        <BackButton />
      </div>
    ),
  };

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-2 sm:px-6 sm:pt-6">
      <SortingCounter address={outcome.address} hero={hero} />
      <AskMarlo initialHint={explainGuess(outcome)} />
    </main>
  );
}
