import Link from "next/link";
import { DEMO_LOST_PATH, SECTION_BY_ID } from "@/lib/sections";
import { CornerShop } from "@/components/site/CornerShop";
import { PencilUnderline } from "@/components/art/Postmark";
import { StreetPreview } from "@/components/site/StreetPreview";

const home = SECTION_BY_ID.counter;

export default function Home() {
  return (
    <main id="main">
      <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-stretch gap-8 px-4 pb-6 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10">
        <div>
          <p className="anim-rise font-hand text-2xl text-ink">The Pocket Post Office, Gali No. 404</p>
          <h1 className="anim-rise delay-1 mt-2 text-[2.25rem] leading-[1.05] text-soil-deep sm:text-[2.75rem] lg:text-[3.25rem]">{home.heading}</h1>
          <PencilUnderline className="mt-3 h-3 w-56 sm:w-80" />
          <p className="anim-rise delay-2 mt-5 max-w-xl text-lg leading-relaxed">{home.intro}</p>
          <StreetPreview />
        </div>

        {/* The street corner the whole site starts from. */}
        <CornerShop />
      </section>

      <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6" aria-labelledby="how-title">
        <div className="paper rounded-3xl p-6 sm:p-10">
          <h2 id="how-title" className="text-3xl text-soil-deep sm:text-4xl">
            What happens when you get lost here
          </h2>
          <p className="mt-3 max-w-3xl text-lg">
            Every address on this site that does not exist ends at Jayesh&rsquo;s dead letter desk, with a real HTTP 404. There, your address becomes a gali: every real page is a house, and the part of your address that doesn&rsquo;t exist is an empty plot with one door still standing.
            Walk down it, knock on the doors, peek through the brass letterboxes, and hand your letter to the house that takes it.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link prefetch={false} href={DEMO_LOST_PATH} className="btn btn-ink">
              Visit the dead letter desk
            </Link>
            <Link href="/staff" className="btn btn-paper">
              Meet the staff
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
