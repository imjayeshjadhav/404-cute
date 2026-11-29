import Link from "next/link";
import { DEMO_LOST_PATH, SECTIONS, SITE_NAME } from "@/lib/sections";

export function SiteFooter() {
  return (
    <footer className="wood mt-20 text-cream">
      <div className="airmail-edge h-2 w-full" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <p className="font-[family-name:var(--font-display)] text-2xl">{SITE_NAME}</p>
          <address className="mt-3 not-italic leading-relaxed text-cream/90">
            Gali No. 404, Chhota Bazaar
            <br />
            Open from dusk until the chai goes cold
          </address>
        </div>
        <nav aria-label="Every house on the gali">
          <p className="font-bold">Every house on the gali</p>
          <ul className="mt-3 space-y-1.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <Link href={s.href} className="underline decoration-pink/70 decoration-2 underline-offset-4 hover:text-pink">
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="font-bold">Lost something?</p>
          <p className="mt-3 text-cream/90">
            Every wrong turn on this site ends at Jayesh&rsquo;s dead letter desk. You can{" "}
            <Link prefetch={false} href={DEMO_LOST_PATH} className="underline decoration-pink/70 decoration-2 underline-offset-4 hover:text-pink">
              visit it on purpose
            </Link>
            .
          </p>
          <p className="mt-6 text-sm text-cream/80">Made for the haX.baby 404 Hackathon.</p>
        </div>
      </div>
    </footer>
  );
}
