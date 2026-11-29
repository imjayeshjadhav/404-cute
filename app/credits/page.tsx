import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";

export const metadata: Metadata = {
  title: "Credits",
  description: "How the Underburrow Post Office was built, the licences, and the AI disclosure.",
};

const CREDITS = [
  { what: "Young Serif", who: "Bartłomiej Różycki", licence: "SIL Open Font License 1.1", via: "Google Fonts (self-hosted by next/font)" },
  { what: "Atkinson Hyperlegible", who: "Braille Institute of America", licence: "SIL Open Font License 1.1", via: "Google Fonts (self-hosted by next/font)" },
  { what: "Gochi Hand", who: "Huerta Tipográfica", licence: "SIL Open Font License 1.1", via: "Google Fonts (self-hosted by next/font)" },
  { what: "Font files for postcards (same three fonts, .woff)", who: "Fontsource", licence: "SIL Open Font License 1.1", via: "@fontsource packages, copied into the repository" },
  { what: "Next.js, React", who: "Vercel and Meta", licence: "MIT", via: "npm" },
  { what: "Motion", who: "Motion Division", licence: "MIT", via: "npm" },
  { what: "Tailwind CSS", who: "Tailwind Labs", licence: "MIT", via: "npm" },
];

export default function CreditsPage() {
  return (
    <main id="main" className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageIntro kicker="The archive" title="Credits" motif="key" colour="#a8173b">
        <p>
          Underburrow Post Office was built for the haX.baby 404 Hackathon, theme &ldquo;The Pocket Post Office&rdquo;.
          The whole site exists so that its 404 page has somewhere real to send you.
        </p>
      </PageIntro>

      <section className="mt-14" aria-labelledby="art">
        <h2 id="art" className="text-3xl text-soil-deep">
          Art and sound
        </h2>
        <p className="mt-3">
          Every illustration (Marlo, the stamps, postmarks, envelope and pigeonholes) is hand-written SVG made for this
          project. The paper grain is an SVG noise filter. Sounds are synthesised live with the Web Audio API and are off
          until you turn them on. There are no image, audio or tracking files on the site.
        </p>
      </section>

      <section className="mt-12" aria-labelledby="libs">
        <h2 id="libs" className="text-3xl text-soil-deep">
          Fonts and libraries
        </h2>
        <div className="paper mt-5 overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[34rem] text-left">
            <caption className="sr-only">Open-source fonts and libraries used, with licences</caption>
            <thead>
              <tr className="bg-soil text-cream">
                <th scope="col" className="px-4 py-3">Asset</th>
                <th scope="col" className="px-4 py-3">By</th>
                <th scope="col" className="px-4 py-3">Licence</th>
                <th scope="col" className="px-4 py-3">From</th>
              </tr>
            </thead>
            <tbody>
              {CREDITS.map((c) => (
                <tr key={c.what} className="border-t border-soil/15">
                  <th scope="row" className="px-4 py-3 font-bold">{c.what}</th>
                  <td className="px-4 py-3">{c.who}</td>
                  <td className="px-4 py-3">{c.licence}</td>
                  <td className="px-4 py-3 text-pencil">{c.via}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="ai">
        <h2 id="ai" className="text-3xl text-soil-deep">
          AI disclosure
        </h2>
        <p className="mt-3">
          This project was built with help from Claude Code (Anthropic), which assisted with concept development, design
          direction, writing the Next.js code and SVG illustrations, copywriting, and testing. The team chose the concept,
          reviewed and directed the work, and is responsible for the result. No AI-generated images or audio are used.
        </p>
      </section>
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
