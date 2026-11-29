import { NextResponse, type NextRequest } from "next/server";
import { SECTION_BY_ID } from "@/lib/sections";
import { sortLetter } from "@/lib/sorter";
import { explainGuess } from "@/lib/guide";
import { clientKey, rateLimit } from "@/lib/limits";

/**
 * GET /api/sort?q=<address or words>
 * Jayesh's sorting desk as an API. Returns every house ranked by how well it
 * matches, with a plain-language reason for the best guess.
 */
export function GET(request: NextRequest) {
  const limited = rateLimit(`sort:${clientKey(request.headers)}`, 60, 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many questions at once. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter), "Cache-Control": "no-store" } },
    );
  }

  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  if (!q.trim()) {
    return NextResponse.json({ error: "Write an address or a few words to sort." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const outcome = sortLetter(q.startsWith("/") ? q : `/${q.trim().replace(/\s+/g, "-")}`);
  const best = SECTION_BY_ID[outcome.best.id];
  return NextResponse.json(
    {
      address: outcome.address,
      words: outcome.words,
      confident: outcome.confident,
      best: { id: best.id, href: best.href, label: best.label, blurb: best.blurb, score: outcome.best.score },
      explanation: explainGuess(outcome),
      ranking: outcome.ranking.map((r) => ({
        id: r.id,
        href: SECTION_BY_ID[r.id].href,
        label: SECTION_BY_ID[r.id].label,
        blurb: SECTION_BY_ID[r.id].blurb,
        score: r.score,
        matched: r.reason,
      })),
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
