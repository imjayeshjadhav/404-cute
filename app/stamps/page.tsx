import type { Metadata } from "next";
import { SECTION_BY_ID } from "@/lib/sections";
import { PageHead } from "@/components/site/PageHead";
import { Mohalla } from "@/components/street/Mohalla";

const page = SECTION_BY_ID.stamps;

export const metadata: Metadata = { title: page.title, description: page.description };

export default function MohallaPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageHead id="stamps" kicker="Kept by Tanuja the shrew" />
      <div className="mt-12">
        <Mohalla />
      </div>
    </main>
  );
}

export const dynamic = "force-static";
