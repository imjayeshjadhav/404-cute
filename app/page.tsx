import Link from "next/link";
import { DEMO_LOST_PATH, SECTIONS } from "@/lib/sections";
import { Marlo } from "@/components/art/Marlo";
import { Stamp, type StampMotif } from "@/components/art/Stamp";
import { Postmark, PencilUnderline } from "@/components/art/Postmark";
import { Tilt } from "@/components/site/Tilt";
import { TryAddress } from "@/components/site/TryAddress";

const DRAWER_MOTIF: Record<string, { motif: StampMotif; colour: string }> = {
  parcels: { motif: "seed", colour: "#256b3e" },
  stamps: { motif: "envelope", colour: "#c21e46" },
  rates: { motif: "acorn", colour: "#5a3e2e" },
  staff: { motif: "mole", colour: "#2f4d8f" },
  credits: { motif: "key", colour: "#a8173b" },
};

const RIBBON: { motif: StampMotif; colour: string; value: string }[] = [
  { motif: "envelope", colour: "#c21e46", value: "1a" },
  { motif: "mole", colour: "#2f4d8f", value: "2a" },
  { motif: "seed", colour: "#256b3e", value: "3a" },
  { motif: "lamp", colour: "#5a3e2e", value: "5a" },
  { motif: "door", colour: "#a8173b", value: "404" },
  { motif: "acorn", colour: "#2f4d8f", value: "8a" },
  { motif: "key", colour: "#c21e46", value: "9a" },
];

const STEPS = [
  {
    title: "A link leads somewhere empty",
    body: "Pages move house all the time. When one does, its post piles up at our dead letter desk instead of vanishing.",
  },
  {
    title: "Marlo reads the address by nose",
    body: "A star-nosed mole can't see much, but can sniff out a smudged word. Marlo circles the drawer the letter most likely belongs in.",
  },
  {
    title: "You post it, and follow it home",
    body: "Drop the letter in the drawer. Every drawer is a real page here, so the delivery is also your way back.",
  },
];

export default function Home() {
  const drawers = SECTIONS.filter((s) => s.id !== "counter");

  return (
    <main id="main">
      {/* ---------------- Hero ---------------- */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-10 pt-6 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <p className="anim-rise font-hand text-2xl text-ink">Open tonight, from dusk until the worms go to bed</p>
          <h1 className="anim-rise delay-1 mt-3 text-[2.9rem] text-soil-deep sm:text-[4.6rem]">
            Letters sorted by moles, mostly on time.
          </h1>
          <PencilUnderline className="mt-3 h-3 w-56 sm:w-80" />
          <p className="anim-rise delay-2 mt-6 max-w-xl text-lg leading-relaxed sm:text-xl">
            The Underburrow Post Office forwards mail for pages that have moved house. If a link ever leads you underground,
            Marlo at the dead letter desk will help you post it on and find your way home.
          </p>
          <div className="anim-rise delay-3 mt-8 flex flex-wrap gap-3">
            <Link prefetch={false} href={DEMO_LOST_PATH} className="btn btn-ink">
              Visit the dead letter desk
            </Link>
            <Link href="/staff" className="btn btn-paper">
              Meet the staff
            </Link>
          </div>
          <p className="anim-rise delay-4 mt-5 text-pencil">
            The desk is this site&rsquo;s 404 page. Any address that doesn&rsquo;t exist ends up there, with a real
            HTTP 404.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[22rem] sm:max-w-md" aria-hidden="true">
          {/* floating letters */}
          <div className="anim-float absolute -left-6 top-10 z-0 hidden w-24 sm:block [--r0:-14deg] [--r1:-8deg]">
            <div className="paper h-16 rounded-sm">
              <div className="airmail-edge h-1.5" />
            </div>
          </div>
          <div className="anim-float absolute -right-4 bottom-16 z-0 hidden w-20 [animation-delay:-3s] sm:block [--r0:10deg] [--r1:16deg]">
            <div className="h-14 rounded-sm bg-pink-soft shadow-md" />
          </div>

          <div className="anim-drop delay-1 relative z-10 [--settle:-4deg]">
            <Tilt max={12}>
              <span className="stamp-shadow block w-full">
              <span className="stamp block w-full [--r:9px]">
                <span className="stamp-face block bg-airmail">
                  <span className="relative block aspect-[4/5]">
                    <span className="absolute inset-3 rounded-sm border-2 border-cream/40" />
                    <span className="absolute inset-x-0 top-[6%] text-center font-[family-name:var(--font-display)] text-2xl text-cream sm:text-3xl">
                      Underburrow
                    </span>
                    <span className="absolute inset-x-[12%] bottom-[11%] top-[18%]">
                      <Marlo mood="thinking" className="h-full w-full" />
                    </span>
                    <span className="absolute bottom-[4%] right-[7%] font-[family-name:var(--font-display)] text-4xl text-cream">
                      404
                    </span>
                    <span className="absolute bottom-[6%] left-[7%] font-bold text-cream">dead letters</span>
                  </span>
                </span>
              </span>
              </span>
            </Tilt>
          </div>
          <div className="anim-thunk delay-6 absolute -bottom-8 -left-12 z-20 w-64 sm:w-72 [--tilt:-9deg]">
            <Postmark middle="DUSK" bottom="FIRST CLASS" colour="#c21e46" />
          </div>
        </div>
      </section>

      {/* ---------------- Stamp ribbon ---------------- */}
      <div className="marquee relative mt-10 overflow-hidden border-y-2 border-soil-deep/20 bg-[#f6dc86] py-5" aria-hidden="true">
        <div className="marquee-track gap-8">
          {[...RIBBON, ...RIBBON, ...RIBBON, ...RIBBON].map((s, i) => (
            <Stamp key={i} width={58} motif={s.motif} colour={s.colour} value={s.value} tilt={i % 2 ? 4 : -5} />
          ))}
        </div>
      </div>

      {/* ---------------- Drawers ---------------- */}
      <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6" aria-labelledby="drawers-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="drawers-title" className="text-4xl text-soil-deep sm:text-5xl">
            Behind the counter
          </h2>
          <p className="max-w-md text-pencil">
            Five drawers, five departments. These are also the pigeonholes Marlo sorts lost letters into.
          </p>
        </div>
        <ul className="wood mt-8 grid gap-3 rounded-[1.75rem] p-3 sm:grid-cols-2 sm:p-5 lg:grid-cols-5">
          {drawers.map((s) => {
            const art = DRAWER_MOTIF[s.id];
            return (
              <li key={s.id}>
                <Link
                  href={s.href}
                  className="drawer group relative flex h-full min-h-52 flex-col overflow-hidden rounded-xl bg-soil-deep p-3 shadow-[inset_0_12px_20px_rgb(0_0_0/0.45)]"
                >
                  <span className="drawer-letter relative mx-auto mt-2 block" aria-hidden="true">
                    <Stamp width={64} motif={art.motif} colour={art.colour} value="" tilt={-3} />
                  </span>
                  <span className="mt-auto block rounded-lg bg-cream p-3">
                    <span className="block font-[family-name:var(--font-display)] text-xl text-ink">{s.label}</span>
                    <span className="mt-1 block text-[0.95rem] leading-snug text-graphite">{s.blurb}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------------- How a lost letter gets home ---------------- */}
      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="steps-title">
        <h2 id="steps-title" className="max-w-2xl text-4xl text-soil-deep sm:text-5xl">
          How a lost letter gets home
        </h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="relative pl-16">
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-full border-2 border-dashed border-ink font-[family-name:var(--font-display)] text-2xl text-ink"
              >
                {i + 1}
              </span>
              <h3 className="text-2xl text-graphite">{step.title}</h3>
              <p className="mt-2 text-pencil">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- Try it ---------------- */}
      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="try-title">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink p-6 text-cream sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-16 w-72 opacity-25" aria-hidden="true">
            <Postmark middle="ANY TIME" bottom="NOWHERE" colour="#fff6d6" />
          </div>
          <div className="relative grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
            <div>
              <h2 id="try-title" className="text-4xl sm:text-5xl">
                Post a letter to nowhere
              </h2>
              <p className="mt-4 max-w-md text-lg text-cream/90">
                Make up an address. It will come back stamped &ldquo;not found&rdquo;, and Marlo will help you sort it.
                Try a few: the letters notice when you come back.
              </p>
            </div>
            <TryAddress />
          </div>
        </div>
      </section>
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
