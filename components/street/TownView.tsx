"use client";

import Link from "next/link";
import { useState } from "react";
import { SECTION_BY_ID } from "@/lib/sections";
import { clearTown } from "@/lib/town";
import { MAX_TOWN_ADDRESSES } from "@/lib/postcard";
import { specForAddress } from "@/lib/street/house";
import type { TownEntry } from "@/lib/town-model";
import { SpecHouse } from "./HouseSvg";

const dateFormat = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function townPostcardHref(entries: TownEntry[]): string {
  const params = new URLSearchParams();
  for (const e of entries.slice(0, MAX_TOWN_ADDRESSES)) params.append("t", e.a);
  return `/api/postcard?${params.toString()}`;
}

/** A row of houses, one per lost address, lit by lamps. Used on the 404 page from the third visit. */
export function TownTeaser({ entries }: { entries: TownEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="mohalla-teaser" className="paper mt-6 rounded-2xl p-5 sm:p-6" data-mohalla-teaser>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="mohalla-teaser" className="text-2xl text-soil-deep sm:text-3xl">
            Your mohalla, under the lamps
          </h3>
          <p className="mt-1 max-w-xl text-pencil">
            Every address you have lost stays here as a house. {entries.length} so far, kept only in this browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href={townPostcardHref(entries)} target="_blank" rel="noopener" className="btn btn-ink btn-small">
            Get a postcard of my mohalla
            <span className="sr-only"> (opens an image in a new tab)</span>
          </a>
          <Link href="/stamps" className="btn btn-paper btn-small">
            Open my mohalla
          </Link>
        </div>
      </div>
      <ul className="mohalla-row mt-4" aria-label="Your lost addresses">
        {entries.slice(0, 12).map((e) => (
          <li key={e.a} className="mohalla-house">
            <SpecHouse spec={specForAddress(e.a)} className="w-full" />
            <span className="mohalla-name">{e.a}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The full mohalla page: every lost address as a house you can open. */
export function TownView({ entries }: { entries: TownEntry[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const current = entries.find((e) => e.a === picked) ?? null;

  if (entries.length === 0) {
    return (
      <div className="paper rounded-2xl p-6 sm:p-8" data-mohalla-empty>
        <h2 className="text-2xl text-soil-deep sm:text-3xl">The register is empty</h2>
        <p className="mt-2 max-w-xl">
          Nobody has lost an address yet, so there are no houses. Tanuja keeps the pencil sharpened. Lose one on purpose and its house will appear here.
        </p>
        <Link prefetch={false} href="/letters/to-the-old-greenhouse" className="btn btn-ink mt-5">
          Lose an address on purpose
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl text-soil-deep sm:text-3xl">
          {entries.length} {entries.length === 1 ? "house" : "houses"} in your mohalla
        </h2>
        <div className="flex flex-wrap gap-3">
          <a href={townPostcardHref(entries)} target="_blank" rel="noopener" className="btn btn-ink">
            Get a postcard of my mohalla
            <span className="sr-only"> (opens an image in a new tab)</span>
          </a>
          {confirming ? (
            <>
              <button
                type="button"
                className="btn btn-ink"
                onClick={() => {
                  clearTown();
                  setConfirming(false);
                  setPicked(null);
                }}
              >
                Yes, erase the register
              </button>
              <button type="button" className="btn btn-paper" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-paper" onClick={() => setConfirming(true)}>
              Start a fresh mohalla
            </button>
          )}
        </div>
      </div>
      {confirming && (
        <p className="mt-3 font-bold text-ink-deep" role="alert">
          This erases every address in your register, in this browser only. It cannot be undone.
        </p>
      )}

      <ul className="mohalla-row mohalla-row-large mt-6" aria-label="Your lost addresses">
        {entries.map((e) => (
          <li key={e.a} className="mohalla-house">
            <button
              type="button"
              className="mohalla-btn"
              aria-pressed={picked === e.a}
              aria-label={`${e.a}, lost on ${dateFormat(e.t)}${e.to ? `, delivered to ${SECTION_BY_ID[e.to].label}` : ", never delivered"}`}
              onClick={() => setPicked(picked === e.a ? null : e.a)}
            >
              <SpecHouse spec={specForAddress(e.a)} className="w-full" />
              <span className="mohalla-name">{e.a}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-6 min-h-24" aria-live="polite">
        {current ? (
          <div className="paper max-w-2xl rounded-2xl p-5">
            <p className="font-hand text-xl text-ink">Lost on {dateFormat(current.t)}</p>
            <p className="mt-1 break-all font-[family-name:var(--font-display)] text-2xl text-soil-deep">{current.a}</p>
            <p className="mt-2">
              {current.to
                ? `You handed that letter to ${SECTION_BY_ID[current.to].label}.`
                : "You never found where it went."}{" "}
              {current.k?.length ? `You knocked on ${current.k.map((k) => SECTION_BY_ID[k].label).join(", ")}.` : ""}
            </p>
            <a href={current.a} className="link-pencil mt-3 inline-block">
              Walk that gali again
            </a>
          </div>
        ) : (
          <p className="text-pencil">Pick a house to see when you lost it and where its letter went.</p>
        )}
      </div>
    </div>
  );
}
