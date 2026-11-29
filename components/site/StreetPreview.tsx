"use client";

import { useId, useMemo, useState } from "react";
import { SECTIONS } from "@/lib/sections";
import { kindLine } from "@/lib/guide";
import { cleanAddress } from "@/lib/sorter";
import { buildStreet } from "@/lib/street/plan";
import { HouseArt } from "@/components/street/HouseSvg";

const EXAMPLES = [
  { label: "an old greenhouse", path: "/letters/to-the-old-greenhouse" },
  { label: "a file", path: "/downloads/brochure.pdf" },
  { label: "a number", path: "/orders/48213" },
  { label: "an old blog post", path: "/2019/05/my-first-post" },
  { label: "a locked door", path: "/wp-admin" },
  { label: "a typo", path: "/parcles" },
  { label: "capital letters", path: "/PARCELS" },
  { label: "somewhere deep", path: "/a/b/c/d/e/f" },
];

/** Turns whatever the visitor typed (a path, a pasted URL, words) into a path. */
function toPath(raw: string): string {
  let v = raw.trim();
  if (!v) return "";
  try {
    if (/^https?:\/\//i.test(v)) v = new URL(v).pathname;
  } catch {
    /* not a URL: treat as text */
  }
  v = v.replace(/\s+/g, "-").slice(0, 80);
  return v.startsWith("/") ? v : `/${v}`;
}

/**
 * Type any address and see the gali it would live on, drawn by the very same
 * engine the 404 page uses. "Walk this gali" is a plain link, so it makes a
 * real request and ends at a real 404.
 */
export function StreetPreview() {
  const id = useId();
  const [value, setValue] = useState("/letters/to-the-old-greenhouse");
  const path = toPath(value);
  const real = SECTIONS.find((s) => s.href === path.toLowerCase().replace(/\/+$/, "") || (path === "/" && s.id === "counter"));
  const plan = useMemo(() => (path && !real ? buildStreet(path) : null), [path, real]);
  const lost = plan?.houses[plan.lostIndex];
  const left = plan && plan.lostIndex > 0 ? plan.houses[plan.lostIndex - 1] : null;
  const right = plan ? plan.houses[plan.lostIndex + 1] : null;
  const named = (h: typeof left) => (h?.type === "lot" ? `the empty plot at ${h.lot?.prefix}` : (h?.label ?? "the end of the gali"));

  return (
    <div className="mt-8" data-street-preview>
      <label htmlFor={`${id}-addr`} className="block font-bold">
        Write an address that doesn&rsquo;t exist
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <div className="flex min-h-12 flex-1 items-center rounded-xl border-2 border-soil-deep bg-cream px-3 focus-within:outline-3 focus-within:outline-solid focus-within:outline-offset-3 focus-within:outline-airmail">
          <input
            id={`${id}-addr`}
            data-target="street-preview"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={120}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${id}-sum`}
            placeholder="/my-missing-page"
            className="font-hand min-w-0 flex-1 bg-transparent py-2 text-xl text-graphite outline-none placeholder:text-pencil/60"
          />
        </div>
        {plan ? (
          <a href={encodeURI(cleanAddress(path))} className="btn btn-ink shrink-0 whitespace-nowrap">
            Walk this gali
          </a>
        ) : (
          <button type="button" className="btn btn-ink shrink-0 whitespace-nowrap" disabled>
            Walk this gali
          </button>
        )}
      </div>

      <p className="mt-3 text-sm leading-8 text-pencil">
        Try an address that is:{" "}
        {EXAMPLES.map((ex, i) => (
          <span key={ex.path}>
            <button type="button" className="link-pencil font-bold" onClick={() => setValue(ex.path)}>
              {ex.label}
            </button>
            {i < EXAMPLES.length - 1 ? ", " : ""}
          </span>
        ))}
      </p>

      <div id={`${id}-sum`} className="mt-5" aria-live="polite">
        {!path && <p className="font-hand text-xl text-pencil">Write anything and the gali will appear.</p>}
        {real && (
          <p className="font-hand text-xl text-ink-deep">
            That is a real page: {real.label}. Nothing is lost there. Try an address that doesn&rsquo;t exist.
          </p>
        )}
        {plan && lost && (
          <>
            <div className="gali gali-mini gali-sky-0" aria-hidden="true">
              <div className="gali-scroll">
                <div className="gali-track">
                  <ul className="gali-houses">
                    {plan.houses.map((h) => (
                      <li key={h.id} className="slot" data-type={h.type} data-selected={h.id === lost.id}>
                        <div className="slot-btn">
                          <span className="slot-art">
                            <HouseArt house={h} />
                          </span>
                          <span className="slot-plate">{h.plate}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <p className="mt-3 max-w-2xl">
              <span className="font-hand text-xl text-ink">Door {lost.plate} of {plan.houses.length}: </span>
              your address sits between {named(left)} and {named(right)}. {kindLine(plan.primary, plan)}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
