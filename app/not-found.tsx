import type { Metadata } from "next";
import Link from "next/link";
import dynamic from "next/dynamic";
import { headers } from "next/headers";
import { SECTION_BY_ID } from "@/lib/sections";
import { sortLetter } from "@/lib/sorter";
import { explainGuess } from "@/lib/guide";
import { buildStreet } from "@/lib/street/plan";
import { PencilUnderline } from "@/components/art/Postmark";
import { BackButton } from "@/components/letter/BackButton";
import { AskAtCounter } from "@/components/letter/AskAtCounter";
import { StreetDirectory } from "@/components/street/StreetDirectory";
import { LostInLanguages } from "@/components/letter/LostInLanguages";
import { LampTeaser } from "@/components/street/LampTeaser";

// The interactive gali is code-split, so the rest of the site never downloads it.
// It is still rendered on the server, so the street is in the first HTML.
const StreetScene = dynamic(() => import("@/components/street/StreetScene").then((mod) => mod.StreetScene));

export const metadata: Metadata = {
  title: "Page moved out (404)",
  description: "This page has moved. Jayesh at the Chhota Dak Ghar dead letter desk has laid your address out as a gali, so you can walk to where it went.",
};

/** Host of the page that sent the visitor here, if the browser told us. */
function senderHost(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).hostname.replace(/^www\./, "").slice(0, 60) || null;
  } catch {
    return null;
  }
}

/**
 * Served for every URL that does not match a real page, at any depth, with an
 * HTTP 404 status. The headline, explanation, links and directory are plain
 * server-rendered HTML: a visitor who skips the gali entirely still learns
 * what happened and where to go.
 */
export default async function NotFound() {
  const h = await headers();
  const plan = buildStreet(h.get("x-lost-path") ?? "/");
  const dest = SECTION_BY_ID[plan.destination.sectionId];
  const suggestHome = !plan.destination.confident || dest.id === "counter";
  const sender = senderHost(h.get("referer"));

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-3 sm:px-6 sm:pt-8">
      <header className="grid gap-x-12 gap-y-4 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="anim-rise font-hand text-2xl text-ink">Error 404 at the dead letter desk</p>
          <h1 className="anim-rise delay-1 mt-1 text-[2.6rem] text-wine sm:text-6xl">This page packed up and moved.</h1>
          <PencilUnderline className="mt-3 h-3 w-48 sm:w-72" />
        </div>
        <div>
          <p className="anim-rise delay-2 text-lg leading-relaxed">
            You followed a link to{" "}
            <span className="inline-block max-w-full rounded bg-cream px-1.5 align-bottom font-bold text-graphite [overflow-wrap:anywhere]">{plan.address}</span>
            {plan.greenhouse
              ? ", the Old Greenhouse's new address. No page of this site lives here: the greenhouse does. Walk down the lane below and hand its letter over, or head home any time."
              : `, but no page lives at that address any more. Nothing is broken on your side. ${
                  suggestHome
                    ? "Jayesh the mole can't read where it went, so the front counter is the best place to start again."
                    : `Jayesh the mole thinks it belongs in ${dest.label}.`
                }`}
          </p>
          {sender && <p className="font-hand mt-2 text-xl text-pencil">Postmarked from {sender}. Whoever sent you might like to know.</p>}
          <div className="anim-rise delay-3 mt-4 flex flex-wrap gap-3">
            {suggestHome ? (
              <Link href="/" className="btn btn-ink">
                Back to the front counter
              </Link>
            ) : (
              <>
                <Link href={dest.href} className="btn btn-ink">
                  Go to {dest.label}
                </Link>
                <Link href="/" className="btn btn-paper" aria-label="Back to the front counter">
                  <span className="sm:hidden">Front counter</span>
                  <span className="hidden sm:inline">Back to the front counter</span>
                </Link>
              </>
            )}
            <BackButton />
          </div>
          <div className="hidden sm:block">
            <LostInLanguages destLabel={suggestHome ? null : dest.label} destHref={suggestHome ? null : dest.href} />
          </div>
        </div>
      </header>

      <div className="mt-6 sm:mt-8">
        <StreetScene plan={plan} />
      </div>

      {/* On phones the languages sit just below the gali, so the street stays on the first screen. */}
      <div className="mt-6 sm:hidden">
        <LostInLanguages destLabel={suggestHome ? null : dest.label} destHref={suggestHome ? null : dest.href} />
      </div>

      {/*
        Everything else that helps, folded away so the first screen stays simple: the
        street in words, the search counter and (from the third visit) your mohalla.
        A plain <details>: it works without JavaScript and screen readers can open it.
      */}
      <details className="more-ways mt-10" data-more-ways>
        <summary className="more-ways-summary">More ways home: every page in words, and a search counter</summary>
        <div className="mt-6">
          <StreetDirectory plan={plan} />
        </div>
        <div className="mt-10">
          <AskAtCounter initialHint={explainGuess(sortLetter(plan.address))} />
        </div>
        <LampTeaser />
      </details>
    </main>
  );
}
