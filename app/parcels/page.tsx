import type { Metadata } from "next";
import { SECTION_BY_ID } from "@/lib/sections";
import { PageHead } from "@/components/site/PageHead";
import { SeedShelf } from "@/components/parcels/SeedShelf";

const page = SECTION_BY_ID.parcels;

export const metadata: Metadata = { title: page.title, description: page.description };

export default function ParcelsPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageHead id="parcels" kicker="Ashwini the hedgehog's house" />
      <div className="mt-12">
        <SeedShelf />
      </div>
    </main>
  );
}

export const dynamic = "force-static";
