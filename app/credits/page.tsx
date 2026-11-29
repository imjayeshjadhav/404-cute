import type { Metadata } from "next";
import { SECTION_BY_ID } from "@/lib/sections";
import { PageHead } from "@/components/site/PageHead";
import { ShiftReceipt } from "@/components/story/ShiftReceipt";

const page = SECTION_BY_ID.credits;

export const metadata: Metadata = { title: page.title, description: page.description };

interface Line {
  item: string;
  by: string;
  licence: string;
}

const FONTS: Line[] = [
  { item: "Young Serif", by: "Bartłomiej Różycki", licence: "SIL OFL 1.1" },
  { item: "Atkinson Hyperlegible", by: "Braille Institute of America", licence: "SIL OFL 1.1" },
  { item: "Gochi Hand", by: "Huerta Tipográfica", licence: "SIL OFL 1.1" },
  { item: "Kalam (the Hindi signage)", by: "Indian Type Foundry", licence: "SIL OFL 1.1" },
  { item: "The same three Latin fonts as .woff files, for postcards", by: "Fontsource", licence: "SIL OFL 1.1" },
];

const LIBRARIES: Line[] = [
  { item: "Next.js and React", by: "Vercel and Meta", licence: "MIT" },
  { item: "Tailwind CSS", by: "Tailwind Labs", licence: "MIT" },
  { item: "puppeteer-core (tests only)", by: "the Puppeteer authors", licence: "Apache-2.0" },
  { item: "axe-core (tests only)", by: "Deque Systems", licence: "MPL-2.0" },
  { item: "tsx (tests only)", by: "Hiroki Osame", licence: "MIT" },
];

function Section({ title, lines }: { title: string; lines: Line[] }) {
  return (
    <section aria-label={title} className="mt-6">
      <h2 className="font-[family-name:var(--font-display)] text-xl text-wine">{title}</h2>
      <ul className="mt-2">
        {lines.map((l) => (
          <li key={l.item} className="receipt-line">
            <span className="receipt-item">
              {l.item}
              <span className="block text-sm text-pencil">
                {l.by}, {l.licence}
              </span>
            </span>
            <span className="receipt-price">0 annas</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function CreditsPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageHead id="credits" kicker="The archive" />

      {/* The epilogue: the visitor's own shift, then who made the site. */}
      <ShiftReceipt />

      <article className="receipt mx-auto mt-12 max-w-xl" aria-labelledby="receipt-title">
        <div className="text-center">
          <p lang="hi" className="font-deva text-2xl text-ink">
            छोटा डाक घर
          </p>
          <h2 id="receipt-title" className="font-[family-name:var(--font-display)] text-2xl text-wine">
            Chhota Dak Ghar
          </h2>
          <p className="text-sm text-pencil">Gali No. 404, Chhota Bazaar</p>
          <p className="mt-1 text-sm text-pencil">Receipt for: how this post office was built</p>
        </div>

        <Section title="Fonts" lines={FONTS} />
        <Section title="Libraries" lines={LIBRARIES} />

        <section aria-label="Art and sound" className="mt-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl text-wine">Art and sound</h2>
          <p className="mt-2">
            Every house, character, stamp and postmark is hand-written SVG made for this project. The paper grain is an SVG noise filter. Sounds are synthesised live with the Web Audio API and stay off until you turn them on. There are no stock images, audio files or trackers.
          </p>
        </section>

        <p className="receipt-total">
          <span>Total charged</span>
          <span>0 annas</span>
        </p>

        <section aria-labelledby="ai-title" className="mt-6">
          <h2 id="ai-title" className="font-[family-name:var(--font-display)] text-xl text-wine">
            AI disclosure
          </h2>
          <p className="mt-2">
            This project was built with help from Claude Code (Anthropic), which assisted with concept development, design direction, writing the Next.js code and SVG illustrations, copywriting, and testing. The team chose the concept, reviewed and directed the work, and is responsible for the result. No AI-generated images or audio are used.
          </p>
        </section>

        <p className="mt-8 text-center font-hand text-xl text-ink">Thank you. Please come again, by any address.</p>
        <div className="receipt-barcode" aria-hidden="true" />
      </article>
    </main>
  );
}

export const dynamic = "force-static";
