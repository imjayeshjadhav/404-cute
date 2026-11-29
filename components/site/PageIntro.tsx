import type { ReactNode } from "react";
import { Stamp, type StampMotif } from "@/components/art/Stamp";
import { PencilUnderline } from "@/components/art/Postmark";

export function PageIntro({
  kicker,
  title,
  children,
  motif,
  colour,
}: {
  kicker: string;
  title: string;
  children: ReactNode;
  motif: StampMotif;
  colour: string;
}) {
  return (
    <header className="flex flex-col-reverse items-start gap-8 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-2xl">
        <p className="anim-rise font-hand text-2xl text-ink">{kicker}</p>
        <h1 className="anim-rise delay-1 mt-2 text-5xl text-soil-deep sm:text-6xl">{title}</h1>
        <PencilUnderline className="mt-3 h-3 w-44 sm:w-64" />
        <div className="anim-rise delay-2 mt-5 text-lg leading-relaxed">{children}</div>
      </div>
      <div className="anim-drop shrink-0 [--settle:6deg]">
        <Stamp width={120} motif={motif} colour={colour} value="" />
      </div>
    </header>
  );
}
