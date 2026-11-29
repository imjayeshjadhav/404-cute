"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS } from "@/lib/sections";
import { Stamp } from "@/components/art/Stamp";

/** Home is the brand link; every other page is in the nav. */
const NAV = SECTIONS.filter((s) => s.id !== "counter");

/**
 * The brand link doubles as "Home". When you are on the front counter it is
 * marked as the current page, both visually (a pencilled underline) and for
 * assistive technology (aria-current).
 */
export function BrandLink() {
  const pathname = usePathname();
  const here = pathname === "/";
  return (
    <Link
      href="/"
      aria-current={here ? "page" : undefined}
      className="group flex items-center gap-3 rounded-lg"
      aria-label="Underburrow Post Office, front counter"
    >
      <Stamp
        width={34}
        motif="mole"
        value=""
        colour="#c21e46"
        className="transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
      />
      <span className="flex flex-col leading-none">
        <span
          className={`font-[family-name:var(--font-display)] text-xl text-ink sm:text-2xl ${
            here ? "underline decoration-wavy decoration-2 underline-offset-[6px]" : ""
          }`}
        >
          Underburrow Post
        </span>
        <span className="font-hand text-base text-pencil">sorted by moles since the big oak</span>
      </span>
    </Link>
  );
}

/**
 * Main navigation. The page you are on is filled in strawberry, like a stamp
 * that has just been pressed, and is announced as the current page.
 * On a missing page nothing matches, so nothing is highlighted.
 */
export function NavLinks() {
  const pathname = usePathname();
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
                  here
                    ? "bg-ink text-cream shadow-[0_3px_0_var(--color-soil-deep)]"
                    : "text-graphite hover:bg-cream hover:text-ink"
                }`}
              >
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
