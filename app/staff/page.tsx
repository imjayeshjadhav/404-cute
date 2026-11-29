import type { Metadata } from "next";
import Link from "next/link";
import { DEMO_LOST_PATH, SECTION_BY_ID } from "@/lib/sections";
import { PageHead } from "@/components/site/PageHead";
import { NextDoor } from "@/components/story/Says";
import { ShiftRota } from "@/components/staff/ShiftRota";

const page = SECTION_BY_ID.staff;

export const metadata: Metadata = { title: page.title, description: page.description };

export default function StaffPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
      <PageHead id="staff" kicker="Who keeps the post moving" />
      <div className="mt-12">
        <ShiftRota />
      </div>
      <p className="mt-10 text-lg">
        Jayesh is usually at the dead letter desk after dark.{" "}
        <Link prefetch={false} href={DEMO_LOST_PATH} className="link-pencil">
          Visit it on purpose
        </Link>
        .
      </p>
      <NextDoor page="staff" />
    </main>
  );
}

export const dynamic = "force-static";
