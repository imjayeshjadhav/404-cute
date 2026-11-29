import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { StampAlbum } from "@/components/site/StampAlbum";

export const metadata: Metadata = {
  title: "Stamp Album",
  description: "Every stamp you have earned at the Underburrow dead letter desk.",
};

export default function StampsPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageIntro kicker="Kept by Pim the shrew" title="Stamp Album" motif="envelope" colour="#c21e46">
        <p>
          Stamps are earned at the dead letter desk, not bought. Pim presses each one here, under glass. Your album lives
          in this browser only, and nobody else can see it.
        </p>
      </PageIntro>
      <StampAlbum />
    </main>
  );
}

// Real pages are prerendered. (The 404 page reads request headers, which would otherwise
// make every page render per request.)
export const dynamic = "force-static";
