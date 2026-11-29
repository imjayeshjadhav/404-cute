import type { Metadata } from "next";
import Link from "next/link";
import { DEMO_LOST_PATH } from "@/lib/sections";
import { Marlo } from "@/components/art/Marlo";
import { Stamp, type StampMotif } from "@/components/art/Stamp";
import { PageIntro } from "@/components/site/PageIntro";

export const metadata: Metadata = {
  title: "Meet the Staff",
  description: "The moles, shrews and one toad who keep the Underburrow post moving.",
};

const STAFF: { name: string; role: string; bio: string; motif: StampMotif; colour: string }[] = [
  {
    name: "Hazel",
    role: "Hedgehog, Seeds & Parcels",
    bio: "Handles anything that might sprout. Prickly about labelling, gentle with bulbs.",
    motif: "seed",
    colour: "#256b3e",
  },
  {
    name: "Pim",
    role: "Shrew, Stamp Album",
    bio: "Licks, presses and files every stamp. Has never once been seen sitting down.",
    motif: "envelope",
    colour: "#c21e46",
  },
  {
    name: "Old Bramble",
    role: "Toad, Postal Rates",
    bio: "Sets the prices, checks the acorns, and naps on the scales between deliveries.",
    motif: "acorn",
    colour: "#5a3e2e",
  },
];

export default function StaffPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageIntro kicker="Who keeps the post moving" title="Meet the Staff" motif="mole" colour="#2f4d8f">
        <p>Four of us, one burrow, and a lot of letters. Say hello at the counter any evening.</p>
      </PageIntro>

      <section className="paper mt-14 grid items-center gap-8 rounded-3xl p-6 sm:p-10 md:grid-cols-[auto_1fr]" aria-labelledby="marlo">
        <div className="mx-auto w-44 sm:w-56">
          <Marlo mood="happy" title="Marlo, smiling" />
        </div>
        <div>
          <p className="font-hand text-2xl text-ink">Night shift, dead letter desk</p>
          <h2 id="marlo" className="mt-1 text-4xl text-soil-deep">
            Marlo
          </h2>
          <p className="mt-3 max-w-2xl text-lg">
            A star-nosed mole who reads addresses with the pink star of feelers on the end of the nose. Marlo can&rsquo;t
            see much, but can tell &ldquo;greenhouse&rdquo; from &ldquo;greenhus&rdquo; in the dark, which is why every
            letter for a page that moved ends up on Marlo&rsquo;s desk.
          </p>
          <Link prefetch={false} href={DEMO_LOST_PATH} className="btn btn-ink mt-6">
            Visit Marlo&rsquo;s desk
          </Link>
        </div>
      </section>

      <ul className="mt-8 grid gap-6 md:grid-cols-3">
        {STAFF.map((s) => (
          <li key={s.name} className="paper rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1">
            <Stamp width={70} motif={s.motif} colour={s.colour} value="" tilt={-4} />
            <h2 className="mt-5 text-3xl text-soil-deep">{s.name}</h2>
            <p className="font-hand text-xl text-ink">{s.role}</p>
            <p className="mt-2">{s.bio}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
