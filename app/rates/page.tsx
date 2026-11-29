import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";

export const metadata: Metadata = {
  title: "Postal Rates",
  description: "What it costs to send things underground, priced in acorns.",
};

const RATES = [
  { item: "Postcard", weight: "Lighter than a beetle", cost: "1 acorn", time: "Next dusk" },
  { item: "Letter", weight: "Up to one leaf", cost: "2 acorns", time: "Next dusk" },
  { item: "Small parcel", weight: "Fits under a teacup", cost: "5 acorns", time: "Two dusks" },
  { item: "Seed packet", weight: "Any, if it rattles nicely", cost: "1 acorn", time: "Two dusks" },
  { item: "Letter to a page that moved", weight: "Any", cost: "Free", time: "Whenever Marlo finds it" },
  { item: "Anything with a live worm inside", weight: "Wriggling", cost: "Refused", time: "Never" },
];

export default function RatesPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageIntro kicker="Set by Old Bramble the toad" title="Postal Rates" motif="acorn" colour="#5a3e2e">
        <p>
          Bramble revises these every autumn, when the acorns come in. Forwarding mail for pages that have moved is
          always free: it isn&rsquo;t the page&rsquo;s fault the address changed.
        </p>
      </PageIntro>

      <div className="paper mt-14 overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left">
            <caption className="sr-only">Postal rates by item, weight, cost and delivery time</caption>
            <thead>
              <tr className="bg-soil text-cream">
                <th scope="col" className="px-5 py-4 font-bold">What you&rsquo;re sending</th>
                <th scope="col" className="px-5 py-4 font-bold">Weight</th>
                <th scope="col" className="px-5 py-4 font-bold">Cost</th>
                <th scope="col" className="px-5 py-4 font-bold">Arrives</th>
              </tr>
            </thead>
            <tbody>
              {RATES.map((r) => (
                <tr key={r.item} className="border-t border-soil/15 transition-colors hover:bg-butter/60">
                  <th scope="row" className="px-5 py-4 font-[family-name:var(--font-display)] text-lg font-normal text-ink">
                    {r.item}
                  </th>
                  <td className="px-5 py-4">{r.weight}</td>
                  <td className="font-hand px-5 py-4 text-xl">{r.cost}</td>
                  <td className="px-5 py-4 text-pencil">{r.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="font-hand mt-6 text-xl text-pencil">Acorns must be dry. Bramble checks.</p>
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
