"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS, SITE_GLOSS, SITE_NAME } from "@/lib/sections";
import { Stamp } from "@/components/art/Stamp";

/** Home is the brand link; every other page is in the nav. */
const NAV = SECTIONS.filter((s) => s.id !== "counter");
const REAL = new Set(SECTIONS.map((s) => s.href));

function normalise(pathname: string | null): string {
  if (!pathname) return "/";
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

/**
 * The brand link doubles as "Home". On the front counter it is marked as the
 * current page, visually (a pencilled underline) and for assistive technology
 * (aria-current).
 */
export function BrandLink() {
  const here = normalise(usePathname()) === "/";
  return (
    <Link
      href="/"
      aria-current={here ? "page" : undefined}
      className="group flex items-center gap-3 rounded-lg"
      aria-label={`${SITE_NAME}, ${SITE_GLOSS}. Home.`}
    >
      <Stamp width={34} motif="door" value="" colour="#c21e46" className="transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" />
      <span className="flex flex-col leading-none">
        <span
          className={`pb-1.5 font-[family-name:var(--font-display)] text-xl text-ink sm:text-2xl ${
            here ? "underline decoration-wavy decoration-2 underline-offset-[5px]" : ""
          }`}
        >
          {SITE_NAME}
        </span>
        <span className="font-hand text-base text-pencil">the pocket post office, Gali No. 404</span>
      </span>
    </Link>
  );
}

/**
 * Main navigation. The page you are on is filled in strawberry, like a stamp
 * that has just been pressed, and is announced as the current page. On a
 * missing page nothing matches, so a dashed "You are lost" tag appears
 * instead, and nothing is highlighted.
 */
export function NavLinks() {
  const pathname = normalise(usePathname());
  const lost = !REAL.has(pathname);
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap items-center gap-x-0.5 gap-y-1 text-[0.9rem] font-bold sm:gap-x-1 sm:text-[0.95rem]">
        {NAV.map((s) => {
          const here = pathname === s.href;
          return (
            <li key={s.id}>
              <Link
                href={s.href}
                aria-current={here ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-2 transition-[background-color,color,box-shadow,transform] duration-200 sm:px-3 ${
                  here ? "bg-ink text-cream shadow-[0_3px_0_var(--color-soil-deep)]" : "text-graphite hover:bg-cream hover:text-ink"
                }`}
              >
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </Link>
            </li>
          );
        })}
        {lost && (
          <li>
            <span
              data-lost
              className="hidden min-h-11 items-center rounded-full border-2 border-dashed border-ink px-3 font-hand text-lg font-normal text-ink-deep sm:inline-flex"
            >
              You are lost
            </span>
          </li>
        )}
      </ul>
    </nav>
  );
}
