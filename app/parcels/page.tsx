import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";

export const metadata: Metadata = {
  title: "Seeds & Parcels",
  description: "Seed packets and small parcels, sorted by Hazel the hedgehog.",
};

const PACKETS = [
  { name: "Moonflower", note: "Opens after dark. Popular with night-shift staff.", price: 3, colour: "#2f4d8f", sow: "Sow at dusk" },
  { name: "Strawberry runner", note: "Sends out little roots looking for a new address.", price: 2, colour: "#c21e46", sow: "Sow in spring" },
  { name: "Butter-yellow cress", note: "Grows on damp blotting paper in a single week.", price: 1, colour: "#b38a12", sow: "Sow any time" },
  { name: "Old greenhouse tomato", note: "Recovered from a dead letter. Very determined.", price: 4, colour: "#256b3e", sow: "Sow under glass" },
  { name: "Clover, lucky mix", note: "One in every packet has four leaves. Probably.", price: 2, colour: "#3c7a4f", sow: "Sow in a lawn" },
  { name: "Worm-approved radish", note: "Underground favourite. Crunchy, slightly rude.", price: 1, colour: "#a8173b", sow: "Sow in rows" },
];

export default function ParcelsPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageIntro kicker="Hazel the hedgehog's department" title="Seeds & Parcels" motif="seed" colour="#256b3e">
        <p>
          Anything that might sprout in transit is sent here. Hazel checks every packet for leaks, labels it in tidy pencil
          and keeps the shelf at exactly burrow temperature. Prices are in acorns.
        </p>
      </PageIntro>

      <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {PACKETS.map((p, i) => (
          <li
            key={p.name}
            className="paper group relative rounded-b-2xl rounded-t-md transition-transform duration-300 hover:-translate-y-1.5 hover:rotate-[-0.6deg]"
            style={{ ["--c" as string]: p.colour }}
          >
            {/* the crimped top of a seed packet */}
            <div
              aria-hidden="true"
              className="h-3 rounded-t-md"
              style={{ background: `repeating-linear-gradient(90deg, ${p.colour} 0 6px, transparent 6px 10px)` }}
            />
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl" style={{ color: p.colour }}>
                  {p.name}
                </h2>
                <span className="font-hand shrink-0 rounded-full bg-butter px-3 py-0.5 text-lg text-graphite">
                  {p.price} {p.price === 1 ? "acorn" : "acorns"}
                </span>
              </div>
              <p className="mt-2 text-graphite">{p.note}</p>
              <p className="font-hand mt-4 text-lg text-pencil">
                {p.sow}. Packet no. {String(i + 1).padStart(3, "0")}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <section className="paper ruled mt-14 rounded-3xl p-6 sm:p-10" aria-labelledby="track">
        <h2 id="track" className="text-3xl text-soil-deep">
          Where is my parcel?
        </h2>
        <p className="mt-3 max-w-2xl">
          Parcels travel by worm tunnel and usually arrive within two dusks. If yours went missing, it most likely
          ended up at the dead letter desk with everything else that lost its way.
        </p>
      </section>
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
