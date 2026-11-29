import { SECTION_BY_ID } from "@/lib/sections";
import { Prologue } from "@/components/story/Prologue";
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
          <h1 className="anim-rise delay-1 mt-2 text-[2.25rem] leading-[1.05] text-wine sm:text-[2.75rem] lg:text-[3.25rem]">{home.heading}</h1>
          <PencilUnderline className="mt-3 h-3 w-56 sm:w-80" />
          <p className="anim-rise delay-2 mt-5 max-w-xl text-lg leading-relaxed">{home.intro}</p>
          <StreetPreview />
        </div>

        {/* The street corner the whole site starts from. */}
        <CornerShop />
      </section>

      {/* Chapter 0: tonight's undeliverable letter, and the mission. */}
      <Prologue />
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
