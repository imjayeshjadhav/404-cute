# Underburrow Post Office

A tiny post office run by moles, built for the **haX.baby 404 Hackathon** (theme: *The Pocket Post Office*).

Every address on this site that doesn't exist lands at **Marlo's dead letter desk**: a 404 page where a star-nosed mole hands you a letter for a page that moved out. You help with one delivery by posting the letter into a pigeonhole. Every pigeonhole is a real page on the site, so the delivery is also your way home.

- **Broken URL to try:** `/letters/to-the-old-greenhouse` (or any address you make up)
- **Status:** every unknown path, at any depth, returns a real **HTTP 404**

## Run it

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start          # http://localhost:3000
```

Check the 404 status from a terminal:

```bash
curl -I http://localhost:3000/letters/to-the-old-greenhouse   # HTTP/1.1 404 Not Found
curl -I http://localhost:3000/a/b/c/d.html                     # HTTP/1.1 404 Not Found
curl -I http://localhost:3000/parcels                          # HTTP/1.1 200 OK
```

## Deploy

Built for **Vercel** with no extra configuration: import the repository and deploy. Unmatched routes are rendered by `app/not-found.tsx`, which Next.js serves with a 404 status on both direct requests and reloads.

## What a visitor gets on the 404 page

| Layer | What it does |
| --- | --- |
| **Plain explanation** (server-rendered, works without JavaScript) | Says what happened in human words, shows the address you asked for, and gives visible links to the most likely page and to Home. |
| **Marlo's guess** | `lib/sorter.ts` reads the broken address and fuzzy-matches it against the real pages: spelling-tolerant edit distance, prefixes and keywords. For example, `greenhus` is matched to *Seeds & Parcels*. |
| **The delivery** | Drag the letter into a pigeonhole, tap a pigeonhole, or use the keyboard (Tab to the letter, Enter to pick it up, Tab to a drawer, Enter to post it, Esc to put it down). The right drawer stamps the letter and unfolds a forwarding slip that links to that page. |
| **Discovery** | *Hold it to the lamp* reveals a note from the page that used to live at the address. The note changes on your second and third visits. The word Marlo recognised in the address gets a pencilled underline, so her guess is explained, not magic. |
| **Burrow Map** | After a delivery, the site's real pages are drawn as chambers joined by tunnels, and the letter walks the route from the dead letter desk to its drawer. Those are the directions home, computed from the page list with a shortest-path search (`lib/burrow.ts`), described in words for screen readers, and every chamber is a real link. |
| **Smudged addresses** | When no word in the address can be read (the likeliest thing a judge types), Marlo says so honestly: the address smudges, no drawer is circled, and each drawer shows who it is for ("Looking for something to buy or find"). Choosing one delivers by what you wanted, not by a guess. |
| **Notes from your URL** | The tenant's note is built from the words in the broken address, so two invented URLs get two different notes. Visits are counted once per browser tab, so reloading doesn't use up the surprises. |
| **Postmark** | If the browser says which site linked here, the 404 shows "Postmarked from …" so the visitor can tell the sender. |
| **Replay** | *Sort another letter* pulls a different lost letter from Marlo's mailbag, each with its own address, drawer and note, so the second go isn't the first. |
| **Keepsakes** | Stamps are earned on the 404 page (first delivery, lamp reader, lost again, regular customer) and appear in the real `/stamps` album. They are stored in `localStorage` and never leave the browser. |
| **Ask Marlo** | A search field backed by `GET /api/sort?q=`, using the same rules as the pigeonholes. |
| **Postcard** | `GET /api/postcard?path=…&to=…` renders a shareable PNG postcard of your delivery (`next/og`), drawn in the site's own fonts with Marlo on it. It is also the link-preview image when the site is shared. |
| **Sound** | Off by default. When switched on, sounds are synthesised with Web Audio, so there are no audio files. |

The "Go back" button only appears when you arrived from another page on this site. From a fresh tab, the Home link is always visible.

## How the 404 works

- There is **no catch-all route**, so every unknown URL falls through to `app/not-found.tsx` with status 404.
- `proxy.ts` (the Next.js 16 name for middleware) copies the requested path into an `x-lost-path` request header. It never redirects or rewrites, so status codes are untouched. The 404 page reads that header on the server and renders a complete, helpful page before any JavaScript arrives. It covers `/api/*` too, so a mistyped API path shows the address that was asked for.
- `cacheComponents` is deliberately left off in `next.config.ts`, so the 404 page renders in one pass and is never streamed with a 200 status.
- The six real pages are marked `force-static`. The 404 page reads request headers, which would otherwise make every page render per request and be served `no-store`. They are now prerendered and CDN-cacheable; the e2e suite checks this. (An experiment that moved the 404 into a `[...lost]` catch-all was tried and rejected: its content ended up outside the server-rendered HTML and `/%zz` returned 500.)
- The interactive counter is code-split with `next/dynamic`, so other pages don't download it.

## Project structure

```
app/
  page.tsx                 Front counter (landing page)
  not-found.tsx            The dead letter desk (404)
  parcels/ stamps/ rates/ staff/ credits/   Real pages = real pigeonholes
  api/sort/route.ts        Sorting API (JSON)
  api/postcard/route.tsx   Postcard image (PNG); fonts live in api/postcard/fonts/
  globals.css              Design tokens, stamp perforations, motion, reduced motion
components/
  art/                     Hand-written SVG: Marlo, Stamp, Postmark, pencil marks
  letter/                  SortingCounter, AskMarlo, BackButton
  site/                    Header, footer, page intro, stamp album, tilt, try-an-address
lib/
  sections.ts              The single list of real pages
  sorter.ts                Address reading + fuzzy matching
  marlo.ts                 Everything Marlo says
  keepsakes.ts             Visits and stamps (localStorage, fully guarded)
  sound.ts                 Web Audio synth
proxy.ts                   Passes the requested path to the 404 page
```

## Accessibility and performance

- One `h1` per page, landmarks, a skip link, and a visible airmail-blue focus ring on everything.
- The full delivery works with keyboard only; Marlo's lines are announced through a polite live region.
- `prefers-reduced-motion` removes travel, springs and loops; the page stays fully usable.
- Colours were checked against the butter-yellow paper: body text 10.9:1, strawberry ink 4.8:1, airmail blue 6.6:1.
- No images, no audio files, no trackers. Fonts are self-hosted by `next/font`, and the paper texture is an inline SVG filter.

## Tests

```bash
npm run test:unit        # 30 unit tests: the sorter, Burrow Map routes, Marlo's notes
npm run build && npm run test:e2e   # 110+ browser checks against the production build
BASE_URL=https://your-site.vercel.app npm run test:e2e   # the same checks against a deployed site
```

The browser tests need Chrome, Chromium or Edge installed (set `BROWSER_PATH` if it isn't found automatically). They are in `e2e/`: `bench.mjs` is the judge's bench test, `features.mjs` covers the differentiating features, and `a11y.mjs` runs axe-core and a throttled-network load.

## What was tested

The production build was tested with headless Edge (puppeteer-core):

- 404 status on direct load and on reload, for flat and nested invented URLs; 200 for every real page and asset.
- Delivery by click, by drag, by keyboard only (Tab, Enter, Esc) and by touch at 360px with reduced motion.
- A wrong drawer nudges you; the right drawer delivers; the forwarding slip's link navigates to the real page.
- The lamp note appears, and stamps are awarded and shown in the album.
- No horizontal scroll at 360px on any page; no console errors other than the browser's own log of the expected 404 document.
- **axe-core** (WCAG 2.0/2.1 A and AA plus best practices): 0 violations on all six pages and on the 404 page in four states (idle, lamp on, delivered, phone).
- On a 1440×900 laptop the headline, Marlo, the letter and the drawers are all visible without scrolling. On a phone, picking up the letter scrolls the drawers into view, and delivering scrolls the forwarding slip into view.
- Slow connection (throttled to roughly slow 3G, cache off): the explanation and links render in about 2 seconds from the server HTML; the page is about 300 KB in total, most of it fonts and the animation library.
- Odd addresses (`/%zz`, `/<script>…`, very long paths, `/api/nope`, `/PARCELS`) all return 404 and render safely.

See [STORY.md](STORY.md) for the project story, credits and AI disclosure.
