import type { Metadata } from "next";
import { SECTION_BY_ID } from "@/lib/sections";
import { PageHead } from "@/components/site/PageHead";
import { NextDoor } from "@/components/story/Says";
import { RateScale } from "@/components/rates/RateScale";

const page = SECTION_BY_ID.rates;

export const metadata: Metadata = { title: page.title, description: page.description };

export default function RatesPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageHead id="rates" kicker="Veena the toad's house" />
      <div className="mt-12">
        <RateScale />
      </div>
      <NextDoor page="rates" />
    </main>
  );
}

export const dynamic = "force-static";
