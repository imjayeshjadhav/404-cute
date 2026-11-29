import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import type { ReactNode } from "react";
import { SECTION_BY_ID } from "@/lib/sections";
import { formatPin, pinCode } from "@/lib/sorter";
import { createGate, clientKey, rateLimit } from "@/lib/limits";
import { parsePostcardRequest, type PostcardRequest } from "@/lib/postcard";
import { housePrims, primsToSvg, specForAddress } from "@/lib/street/house";

/**
 * GET /api/postcard?path=/lost/address&to=parcels   a letter postcard
 * GET /api/postcard?t=/one&t=/two ...               a postcard of your mohalla
 *
 * Built to fail safely:
 *  - the query string is validated (unknown recipients are a 400, not "undefined");
 *  - characters the fonts cannot draw are shown as their escapes, never dropped;
 *  - fonts and artwork are loaded once, not per request;
 *  - rendering is capped to two at a time and rate limited per client (see
 *    lib/limits.ts for what that can and cannot guarantee);
 *  - the image is fully rendered before anything is sent, so a renderer
 *    failure becomes a simple fallback card or a clean 500, never a dropped
 *    connection;
 *  - results are cached at the CDN.
 */
const FONT_DIR = path.join(process.cwd(), "app", "api", "postcard", "fonts");
const gate = createGate(2);

/** Recently rendered cards, so an identical request that misses the CDN does not render again. */
const MAX_CACHED = 40;
const cards = new Map<string, ArrayBuffer>();
function remember(key: string, png: ArrayBuffer) {
  cards.set(key, png);
  if (cards.size > MAX_CACHED) cards.delete(cards.keys().next().value as string);
}

const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

let fontsPromise: Promise<{ serif: ArrayBuffer; hand: ArrayBuffer; sans: ArrayBuffer }> | undefined;

async function readFont(file: string): Promise<ArrayBuffer> {
  const buf = await readFile(path.join(FONT_DIR, file));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

function loadFonts() {
  fontsPromise ??= Promise.all([
    readFont("young-serif-latin-400-normal.woff"),
    readFont("gochi-hand-latin-400-normal.woff"),
    readFont("atkinson-hyperlegible-latin-700-normal.woff"),
  ])
    .then(([serif, hand, sans]) => ({ serif, hand, sans }))
    .catch((err) => {
      fontsPromise = undefined; // try again next time instead of failing forever
      throw err;
    });
  return fontsPromise;
}

const dataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Jayesh, the mole, drawn once. */
const GUIDE_URI = (() => {
  const feelers = Array.from({ length: 11 }, (_, i) => `<ellipse cx="110" cy="137.5" rx="3.8" ry="8.5" transform="rotate(${(i * 360) / 11} 110 148)" fill="#f7a1b5" stroke="#c21e46" stroke-width="1.3"/>`).join("");
  return dataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
<ellipse cx="110" cy="206" rx="72" ry="9" fill="#592a35" opacity="0.18"/>
<ellipse cx="110" cy="142" rx="72" ry="64" fill="#5a3e2e"/><ellipse cx="110" cy="170" rx="42" ry="30" fill="#77533f"/>
<g transform="rotate(32 168 78)"><rect x="163" y="44" width="10" height="46" rx="2" fill="#f2d26a" stroke="#592a35" stroke-width="2"/><rect x="163" y="44" width="10" height="8" rx="2" fill="#f7a1b5" stroke="#592a35" stroke-width="2"/></g>
<path d="M58 98 Q62 50 110 46 Q158 50 162 98 Z" fill="#2f4d8f" stroke="#1f3463" stroke-width="2.5"/>
<path d="M58 92 Q110 80 162 92 L162 103 Q110 91 58 103 Z" fill="#c21e46"/>
<path d="M112 100 Q152 98 178 112 Q146 118 112 108 Z" fill="#24406f" stroke="#1f3463" stroke-width="2"/>
<rect x="99" y="58" width="22" height="15" rx="2" fill="#fff1cb" stroke="#1f3463" stroke-width="1.5"/><path d="M99.8 59 L110 66.5 L120.2 59" fill="none" stroke="#c21e46" stroke-width="1.6"/>
<ellipse cx="72" cy="146" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55"/><ellipse cx="148" cy="146" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55"/>
<g fill="none" stroke="#1f1510" stroke-width="3" stroke-linecap="round"><path d="M81 124 Q88 115 95 124"/><path d="M125 124 Q132 115 139 124"/></g>
<g fill="rgba(255,246,214,0.22)" stroke="#3c3633" stroke-width="3"><circle cx="88" cy="121" r="14"/><circle cx="132" cy="121" r="14"/><path d="M102 120 Q110 114 118 120" fill="none"/></g>
${feelers}<circle cx="110" cy="148" r="6.5" fill="#f48ba4" stroke="#c21e46" stroke-width="1.3"/>
<path d="M102 165 Q110 172 118 165" fill="none" stroke="#592a35" stroke-width="2.5" stroke-linecap="round"/>
<ellipse cx="58" cy="176" rx="20" ry="14" fill="#f4b6a6" stroke="#b9776a" stroke-width="2"/><ellipse cx="162" cy="176" rx="20" ry="14" fill="#f4b6a6" stroke="#b9776a" stroke-width="2"/>
</svg>`);
})();

/** Long addresses may wrap at slashes and hyphens, never mid-word. */
const wrappable = (s: string) => s.replace(/([/\-_.])/g, "$1​");

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function frame(children: ReactNode) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#fbe7a1", padding: 34, fontFamily: "Atkinson" }}>
      <div style={{ flex: 1, display: "flex", background: "#fff1cb", border: "3px solid #5a3e2e", borderRadius: 18, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14, display: "flex" }}>
          {Array.from({ length: 44 }).map((_, i) => (
            <div key={i} style={{ flex: 1, background: i % 4 === 0 ? "#c21e46" : i % 4 === 2 ? "#2f4d8f" : "#fff1cb" }} />
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}

function stamp(top: number, right: number) {
  return (
    <div style={{ position: "absolute", top, right, width: 140, height: 176, background: "#fff1cb", display: "flex", padding: 10, transform: "rotate(5deg)", boxShadow: "0 4px 0 rgba(90,62,46,0.35), 0 0 0 2px #e8d9a8" }}>
      <div style={{ flex: 1, background: "#c21e46", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff1cb" }}>
        <div style={{ fontFamily: "Young Serif", fontSize: 62, lineHeight: 1 }}>404</div>
        <div style={{ fontSize: 15, marginTop: 6 }}>Gali No. 404</div>
      </div>
    </div>
  );
}

function letterCard(req: Extract<PostcardRequest, { kind: "letter" }>, fallback: boolean) {
  const dest = SECTION_BY_ID[req.to];
  const size = req.text.display.length > 44 ? 28 : req.text.display.length > 28 ? 34 : 40;
  const pin = formatPin(pinCode(req.address));
  return frame(
    <>
      <div style={{ display: "flex", flexDirection: "column", width: 570, padding: "58px 44px 36px", borderRight: "2px dashed #b9a57a", position: "relative" }}>
        <div style={{ fontFamily: "Gochi", fontSize: 32, color: "#c21e46" }}>Namaste from Chhota Dak Ghar</div>
        <div style={{ fontFamily: "Young Serif", fontSize: 52, color: "#592a35", lineHeight: 1.08, marginTop: 10 }}>I helped a lost letter find its way home.</div>
        <div style={{ fontSize: 24, color: "#3c3633", marginTop: 22, lineHeight: 1.4, maxWidth: 330 }}>
          {`Delivered to ${dest.label}, with thanks from Jayesh the mole, night-shift dakiya.`}
        </div>
        <div style={{ marginTop: "auto", fontFamily: "Gochi", fontSize: 26, color: "#6d6461" }}>{`PIN ${pin}`}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GUIDE_URI} width={200} height={200} alt="" style={{ position: "absolute", right: 28, bottom: 18 }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "58px 44px 36px", position: "relative" }}>
        {stamp(44, 40)}
        <div style={{ position: "absolute", top: 150, right: 206, width: 128, height: 128, borderRadius: 64, border: "4px solid rgba(47,77,143,0.85)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "rgba(47,77,143,0.92)", fontSize: 17, transform: "rotate(-12deg)" }}>
          <div style={{ fontSize: 13, letterSpacing: 1 }}>FORWARDED</div>
          <div style={{ fontSize: 17, marginTop: 4 }}>{today()}</div>
        </div>
        <div style={{ marginTop: 290, fontFamily: "Gochi", fontSize: 26, color: "#6d6461" }}>Formerly addressed to</div>
        <div style={{ fontFamily: "Gochi", fontSize: size, color: "#3c3633", marginTop: 4, borderBottom: "2px solid #b9a57a", paddingBottom: 10, lineHeight: 1.15 }}>
          {fallback ? "an address the pencil could not draw" : wrappable(req.text.display)}
        </div>
        {req.text.lossy && !fallback && (
          <div style={{ fontSize: 17, color: "#6d6461", marginTop: 8 }}>Written in a script the pencil cannot draw, so it is shown as escapes.</div>
        )}
        <div style={{ fontFamily: "Gochi", fontSize: 26, color: "#6d6461", marginTop: 20 }}>Now forwarded to</div>
        <div style={{ fontFamily: "Young Serif", fontSize: 42, color: "#c21e46", marginTop: 4, borderBottom: "2px solid #b9a57a", paddingBottom: 10 }}>{dest.label}</div>
      </div>
    </>,
  );
}

function mohallaCard(req: Extract<PostcardRequest, { kind: "mohalla" }>, fallback: boolean) {
  const shown = fallback ? [] : req.addresses;
  return frame(
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "52px 48px 30px", position: "relative" }}>
      {stamp(40, 44)}
      <div style={{ fontFamily: "Gochi", fontSize: 30, color: "#c21e46" }}>Chhota Dak Ghar, Gali No. 404</div>
      <div style={{ fontFamily: "Young Serif", fontSize: 54, color: "#592a35", lineHeight: 1.05, marginTop: 4, maxWidth: 800 }}>My mohalla of lost addresses</div>
      <div style={{ fontSize: 22, color: "#3c3633", marginTop: 8 }}>{`${req.addresses.length} ${req.addresses.length === 1 ? "house" : "houses"}, every one a page that moved.`}</div>
      <div style={{ display: "flex", flexWrap: "wrap", marginTop: 20 }}>
        {shown.map((a, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 175, marginBottom: 4 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUri(primsToSvg(housePrims(specForAddress(a.address))))} width={96} height={163} alt="" />
            <div style={{ fontFamily: "Gochi", fontSize: 19, color: "#3c3633", marginTop: 2, maxWidth: 165, textAlign: "center", overflow: "hidden", height: 24 }}>
              {a.text.display.length > 18 ? `${a.text.display.slice(0, 16)}...` : a.text.display}
            </div>
          </div>
        ))}
      </div>
    </div>,
  );
}

async function render(req: Exclude<PostcardRequest, { kind: "error" }>, fallback: boolean): Promise<ArrayBuffer> {
  const fonts = await loadFonts();
  const image = new ImageResponse(req.kind === "letter" ? letterCard(req, fallback) : mohallaCard(req, fallback), {
    width: 1200,
    height: 750,
    fonts: [
      { name: "Young Serif", data: fonts.serif, weight: 400, style: "normal" },
      { name: "Gochi", data: fonts.hand, weight: 400, style: "normal" },
      { name: "Atkinson", data: fonts.sans, weight: 700, style: "normal" },
    ],
  });
  // Read it fully here, so a renderer failure is caught below instead of dropping the connection later.
  return image.arrayBuffer();
}

const problem = (status: number, message: string, headers: Record<string, string> = {}) =>
  Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function GET(request: NextRequest) {
  const limited = rateLimit(`postcard:${clientKey(request.headers)}`, 20, 60_000);
  if (!limited.ok) {
    return problem(429, "Too many postcards at once. Please wait a moment and try again.", { "Retry-After": String(limited.retryAfter) });
  }

  const parsed = parsePostcardRequest(request.nextUrl.searchParams);
  if (parsed.kind === "error") return problem(parsed.status, parsed.message);

  // The postmark carries today's date, so the date is part of the key.
  const key = `${new Date().toISOString().slice(0, 10)}|${JSON.stringify(parsed)}`;
  const hit = cards.get(key);
  if (hit) return new Response(hit, { headers: { "Content-Type": "image/png", "Cache-Control": CACHE, "X-Postcard-Cache": "hit" } });

  const result = await gate.run(async () => {
    try {
      return { png: await render(parsed, false), fallback: false };
    } catch (error) {
      console.error("postcard render failed, trying the simple card", error);
      return { png: await render(parsed, true), fallback: true };
    }
  }).catch((error) => {
    console.error("postcard fallback failed", error);
    return null;
  });

  if (result === null) return problem(500, "The postcard press jammed. Please try again in a little while.");
  if (result.busy) return problem(503, "The postcard press is busy. Please try again in a few seconds.", { "Retry-After": "3" });

  if (!result.value.fallback) remember(key, result.value.png);
  return new Response(result.value.png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": result.value.fallback ? "no-store" : CACHE,
      ...(result.value.fallback ? { "X-Postcard-Fallback": "1" } : {}),
    },
  });
}

export const dynamic = "force-dynamic";
