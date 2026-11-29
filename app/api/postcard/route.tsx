import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { SECTION_BY_ID, type SectionId } from "@/lib/sections";
import { caseNumber, cleanAddress, sortLetter } from "@/lib/sorter";

/**
 * GET /api/postcard?path=/lost/address&to=parcels
 * A shareable postcard (PNG) of the letter you helped deliver, drawn in the
 * same fonts and colours as the site. Fonts are OFL-licensed .woff files
 * kept next to this route (credited on /credits).
 */

const FONT_DIR = path.join(process.cwd(), "app", "api", "postcard", "fonts");
const font = async (file: string) => {
  const buf = await readFile(path.join(FONT_DIR, file));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
};

/** A compact, static Marlo for the postcard (satori can't use CSS classes). */
function marloDataUri() {
  const feelers = Array.from({ length: 11 }, (_, i) => {
    const deg = (i * 360) / 11;
    return `<ellipse cx="110" cy="137.5" rx="3.8" ry="8.5" transform="rotate(${deg} 110 148)" fill="#f7a1b5" stroke="#c21e46" stroke-width="1.3"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
<ellipse cx="110" cy="206" rx="72" ry="9" fill="#3b271c" opacity="0.18"/>
<ellipse cx="110" cy="142" rx="72" ry="64" fill="#5a3e2e"/><ellipse cx="110" cy="170" rx="42" ry="30" fill="#77533f"/>
<g transform="rotate(32 168 78)"><rect x="163" y="44" width="10" height="46" rx="2" fill="#f2d26a" stroke="#3b271c" stroke-width="2"/><rect x="163" y="44" width="10" height="8" rx="2" fill="#f7a1b5" stroke="#3b271c" stroke-width="2"/></g>
<path d="M58 98 Q62 50 110 46 Q158 50 162 98 Z" fill="#2f4d8f" stroke="#1f3463" stroke-width="2.5"/>
<path d="M58 92 Q110 80 162 92 L162 103 Q110 91 58 103 Z" fill="#c21e46"/>
<path d="M112 100 Q152 98 178 112 Q146 118 112 108 Z" fill="#24406f" stroke="#1f3463" stroke-width="2"/>
<rect x="99" y="58" width="22" height="15" rx="2" fill="#fff6d6" stroke="#1f3463" stroke-width="1.5"/><path d="M99.8 59 L110 66.5 L120.2 59" fill="none" stroke="#c21e46" stroke-width="1.6"/>
<ellipse cx="72" cy="146" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55"/><ellipse cx="148" cy="146" rx="11" ry="6.5" fill="#f7a1b5" opacity="0.55"/>
<g fill="none" stroke="#1f1510" stroke-width="3" stroke-linecap="round"><path d="M81 124 Q88 115 95 124"/><path d="M125 124 Q132 115 139 124"/></g>
<g fill="rgba(255,246,214,0.22)" stroke="#3c3633" stroke-width="3"><circle cx="88" cy="121" r="14"/><circle cx="132" cy="121" r="14"/><path d="M102 120 Q110 114 118 120" fill="none"/></g>
${feelers}<circle cx="110" cy="148" r="6.5" fill="#f48ba4" stroke="#c21e46" stroke-width="1.3"/>
<path d="M102 165 Q110 172 118 165" fill="none" stroke="#3b271c" stroke-width="2.5" stroke-linecap="round"/>
<ellipse cx="58" cy="176" rx="20" ry="14" fill="#f4b6a6" stroke="#b9776a" stroke-width="2"/><ellipse cx="162" cy="176" rx="20" ry="14" fill="#f4b6a6" stroke="#b9776a" stroke-width="2"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Let long addresses wrap at slashes and hyphens, never mid-word. */
const wrappable = (s: string) => s.replace(/([/\-_.])/g, "$1​");

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const address = cleanAddress((params.get("path") ?? "/somewhere").slice(0, 120));
  const toParam = params.get("to") as SectionId | null;
  const dest = toParam && toParam in SECTION_BY_ID ? SECTION_BY_ID[toParam] : SECTION_BY_ID[sortLetter(address).best.id];
  const caseNo = caseNumber(address);
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const addressSize = address.length > 44 ? 28 : address.length > 28 ? 34 : 40;

  const [serif, hand, sans] = await Promise.all([
    font("young-serif-latin-400-normal.woff"),
    font("gochi-hand-latin-400-normal.woff"),
    font("atkinson-hyperlegible-latin-700-normal.woff"),
  ]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fbe7a1", padding: 34, fontFamily: "Atkinson" }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            background: "#fff6d6",
            border: "3px solid #5a3e2e",
            borderRadius: 18,
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* airmail stripe */}
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14, display: "flex" }}>
            {Array.from({ length: 44 }).map((_, i) => (
              <div key={i} style={{ flex: 1, background: i % 4 === 0 ? "#c21e46" : i % 4 === 2 ? "#2f4d8f" : "#fff6d6" }} />
            ))}
          </div>

          {/* left: message + Marlo */}
          <div style={{ display: "flex", flexDirection: "column", width: 570, padding: "58px 44px 36px", borderRight: "2px dashed #b9a57a", position: "relative" }}>
            <div style={{ fontFamily: "Gochi", fontSize: 32, color: "#c21e46" }}>Greetings from the Underburrow</div>
            <div style={{ fontFamily: "Young Serif", fontSize: 52, color: "#3b271c", lineHeight: 1.08, marginTop: 10 }}>
              I helped a lost letter find its way home.
            </div>
            <div style={{ fontSize: 24, color: "#3c3633", marginTop: 22, lineHeight: 1.4, maxWidth: 330 }}>
              {`Delivered to ${dest.label}, with thanks from Marlo the mole at the dead letter desk.`}
            </div>
            <div style={{ marginTop: "auto", fontFamily: "Gochi", fontSize: 26, color: "#6d6461" }}>{`Case ${caseNo}`}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={marloDataUri()} width={210} height={210} alt="" style={{ position: "absolute", right: 26, bottom: 18 }} />
          </div>

          {/* right: stamp, postmark, address */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "58px 44px 36px", position: "relative" }}>
            {/* stamp */}
            <div
              style={{
                position: "absolute",
                top: 44,
                right: 40,
                width: 150,
                height: 186,
                background: "#fff6d6",
                display: "flex",
                padding: 10,
                transform: "rotate(5deg)",
                boxShadow: "0 4px 0 rgba(90,62,46,0.35), 0 0 0 2px #e8d9a8",
              }}
            >
              <div style={{ flex: 1, background: "#c21e46", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff6d6" }}>
                <div style={{ fontFamily: "Young Serif", fontSize: 66, lineHeight: 1 }}>404</div>
                <div style={{ fontSize: 17, marginTop: 6 }}>Underburrow</div>
              </div>
            </div>
            {/* postmark, tucked beside the stamp so the two never overlap text */}
            <div
              style={{
                position: "absolute",
                top: 150,
                right: 214,
                width: 128,
                height: 128,
                borderRadius: 64,
                border: "4px solid rgba(47,77,143,0.85)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "rgba(47,77,143,0.92)",
                fontSize: 17,
                transform: "rotate(-12deg)",
              }}
            >
              <div style={{ fontSize: 13, letterSpacing: 1 }}>FORWARDED</div>
              <div style={{ fontSize: 17, marginTop: 4 }}>{date}</div>
            </div>

            <div style={{ marginTop: 290, fontFamily: "Gochi", fontSize: 26, color: "#6d6461" }}>Formerly addressed to</div>
            <div
              style={{
                fontFamily: "Gochi",
                fontSize: addressSize,
                color: "#3c3633",
                marginTop: 4,
                borderBottom: "2px solid #b9a57a",
                paddingBottom: 10,
                lineHeight: 1.15,
              }}
            >
              {wrappable(address)}
            </div>
            <div style={{ fontFamily: "Gochi", fontSize: 26, color: "#6d6461", marginTop: 22 }}>Now forwarded to</div>
            <div style={{ fontFamily: "Young Serif", fontSize: 42, color: "#c21e46", marginTop: 4, borderBottom: "2px solid #b9a57a", paddingBottom: 10 }}>
              {dest.label}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 750,
      fonts: [
        { name: "Young Serif", data: serif, weight: 400, style: "normal" },
        { name: "Gochi", data: hand, weight: 400, style: "normal" },
        { name: "Atkinson", data: sans, weight: 700, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
