import Link from "next/link";
import { SECTIONS } from "@/lib/sections";
import { Stamp } from "@/components/art/Stamp";

const NAV = SECTIONS.filter((s) => s.id !== "counter" && s.id !== "credits");

export function SiteHeader() {
  return (
    <header className="relative z-20">
      <div className="airmail-edge h-2 w-full" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-3 rounded-lg" aria-label="Underburrow Post Office, front counter">
          <Stamp
            width={34}
            motif="mole"
            value=""
            colour="#c21e46"
            className="transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
          />
          <span className="flex flex-col leading-none">
            <span className="font-[family-name:var(--font-display)] text-xl text-ink sm:text-2xl">Underburrow Post</span>
            <span className="font-hand text-base text-pencil">sorted by moles since the big oak</span>
          </span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[0.95rem] font-bold">
            {NAV.map((s) => (
              <li key={s.id}>
                <Link
                  href={s.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3 text-graphite transition-colors hover:bg-cream hover:text-ink"
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
