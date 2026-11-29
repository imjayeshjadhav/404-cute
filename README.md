# Chhota Dak Ghar: the Pocket Post Office

*Chhota Dak Ghar* means "the little post office". It is a small post office on Gali No. 404, run by a star-nosed mole called Jayesh, built for the **haX.baby 404 Hackathon** (theme: *The Pocket Post Office*).

Every address on this site that doesn't exist ends at **Jayesh's dead letter desk**, with a real HTTP 404. There, the address you asked for becomes a **gali** (a lane): every real page of the site is a house, the part of your address that doesn't exist is an empty plot, and your letter's own door is still standing in it. You walk the lane, knock on doors, peek through brass letterboxes, and hand the letter to the house that takes it. The delivery ends with directions home.

- **Broken URL to try:** `/letters/to-the-old-greenhouse` (or any address you make up)
- **Status:** every unknown path, at any depth, returns a real **HTTP 404**, including `/ghost/` with a trailing slash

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
curl -I http://localhost:3000/ghost/                           # HTTP/1.1 404 Not Found (no redirect)
curl -I http://localhost:3000/parcels                          # HTTP/1.1 200 OK
```

## Deploy

Built for **Vercel** with no extra configuration: import the repository and deploy. Unmatched routes are rendered by `app/not-found.tsx`, which Next.js serves with a 404 status on direct requests and on reload. After deploying, run the whole test suite against the live site:

```bash
BASE_URL=https://your-site.vercel.app npm run test:e2e
```

Optionally set `NEXT_PUBLIC_SITE_URL` so shared links carry the right preview image.

## The idea: the Street of Doors

**The engine** (`lib/street/`, no UI, fully unit tested) reads the address and lays out the gali:

| It reads | And does |
| --- | --- |
| Each path segment, and which prefixes really exist | Each missing segment becomes a vacant plot; the last one is the letter's door |
| A real first segment (`/parcels/oops`) | The missing part is a plot in the back garden of that real house |
| Real pages | They are the houses, alphabetical like house numbers, with the front counter at the corner |
| The words in the address, spelling mistakes and capitals | Finds the nearest house, and proves it with a string that really appears on that page |
| The *kind* of address: a file (`.pdf`), a number, a dated blog path, a uuid, a locked-door path like `/wp-admin`, a typo, capital letters, a very deep path, non-Latin script | Changes what is drawn on the plot and what Jayesh says. Every kind is detected from a visible pattern in the path, never guessed |
| A hash of the address | Draws the houses (roofs, jharokhas, toran, windows). The same address always gives the same gali; different addresses give visibly different ones |

**The experience** (`components/street/`):

- **Walk** with the arrow keys, the Walk buttons or by swiping. **Knock** to see the real page's title, description and what you can do there. **Peek** through the brass letterbox (press `P`) to read the page's own heading and first sentence. The text comes from `lib/sections.ts`, the same source the pages render, and an end-to-end test checks the two agree.
- All actions live in a **dock under the street**, pinned to the bottom of the screen while you are in the gali, so nobody has to scroll away from the doors.
- **Hand the letter over.** A wrong house tells you which way and how many doors, and why (for example that "greenhouse" really is on the Seeds & Parcels shelf). The right one takes it, and **one** delivery slip shows the way home, with a postcard link.
- If the address can't be read, Jayesh says so honestly and any house will take the letter.
- **Escape** steps back. Nothing traps the visitor: the way home is also in the page above and in a text directory below.

**Repeat discovery** (kept in the browser's `localStorage` only; nothing is required for the experience):

1. *First visit:* discover the gali, find the house, deliver the letter.
2. *Second visit (a new tab):* Jayesh remembers you. Addresses you lost before stand at the far end as ghost houses, houses you knocked on are lit, and the letterboxes glint to teach peeking.
3. *Third visit:* the lamps are lit, and your whole **mohalla** (neighbourhood) of lost addresses appears. You can get a postcard of it.

Visits count once per tab, so reloading doesn't use them up. If storage is blocked or cleared, everything still works.

**The rest of the site** is the same lane, each page with its own interaction: `/` (draw the gali for any address, live), `/parcels` (seed shelf and a planter where plants grow in real time), `/rates` (a brass balance and price board with real sums, weight limit and refused items), `/staff` (a rota driven by your own clock: whoever is off shift is asleep), `/stamps` (your mohalla), `/credits` (a receipt).

## How the 404 works

- There is **no catch-all route**, so every unknown URL falls through to `app/not-found.tsx` with status 404. `skipTrailingSlashRedirect` makes `/ghost/` a 404 directly instead of a 308 redirect first.
- `proxy.ts` (the Next.js 16 name for middleware) copies the requested path into an `x-lost-path` request header. It never redirects or rewrites, so status codes are untouched. It covers `/api/*` too.
- The six real pages are marked `force-static`: they are prerendered and CDN-cacheable. (The 404 page reads request headers, which would otherwise make every page render per request.)
- The headline, explanation, links, the drawn gali and a text directory of every door are all in the **server-rendered HTML**, so the 404 works without JavaScript.

## Hardening

| Concern | What is done |
| --- | --- |
| Postcards for any script | Characters the fonts can't draw (emoji, Arabic, Devanagari, CJK) are shown as their percent-escapes, never dropped or faked, with a note on the card. A renderer failure falls back to a simple card or a clean 500, never a dropped connection |
| Bad recipients | `?to=` is checked against the real list with `Object.hasOwn`; `toString`, `__proto__` and unknown values are a clear 400 |
| Rendering cost | Fonts are loaded once; identical cards are served from memory and the CDN (`s-maxage`); at most two render at a time (503 with `Retry-After` when busy) |
| Rate limiting | 20 postcards and 60 searches per minute per client, with `429` and `Retry-After` |
| Security headers | CSP, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies, COOP/CORP, HSTS |

**Limitations that the app can't solve alone:**

- The rate limiter and the memory cache live in one server instance. On a serverless host each instance counts separately, so they blunt a single noisy client but not a distributed one. Real protection needs the platform (for example a Vercel Firewall rate-limit rule). The CDN cache is what actually keeps repeat requests away from the app.
- The client address comes from `X-Forwarded-For`, which is only trustworthy on a host that overwrites it (Vercel does).
- The CSP allows `'unsafe-inline'` for scripts and styles because Next.js writes small inline bootstraps; a nonce-based policy would make every page render per request and lose caching.
- An uncached postcard still costs about a second of CPU to render.

## Project structure

```
app/
  page.tsx                 Landing: draw the gali for any address
  not-found.tsx            The dead letter desk (every 404)
  parcels/ rates/ staff/ stamps/ credits/   The real houses
  api/sort/route.ts        Sorting API (JSON)
  api/postcard/route.tsx   Postcards (PNG): one letter, or your mohalla
components/
  street/                  StreetScene (the walk), Doorstep, TownView, HouseSvg, StreetDirectory
  art/                     Guide (Jayesh), Cast (the other three), Stamp, Postmark
  parcels/ rates/ staff/   The interactive parts of those pages
  site/                    Header, footer, landing pieces
lib/
  sections.ts              Every real page and what is really on it (single source of truth)
  street/                  The engine: kinds.ts (reading an address), plan.ts (the gali), house.ts (drawing)
  data/                    Packets, rates, staff and shifts
  guide.ts                 Everything Jayesh says
  sorter.ts                Address cleaning, fuzzy matching, PIN codes
  town-model.ts, garden.ts Pure models for the mohalla and the planter
  limits.ts, postcard.ts   Rate limiting, concurrency gate, postcard validation
tests/unit/                Unit tests
e2e/                       Browser tests (puppeteer-core + axe-core)
proxy.ts                   Passes the requested path to the 404 page
```

## Tests

```bash
npm run test:unit                    # the engine, houses, data, storage models, limits, postcard validation
npm run build && npm run test:e2e    # browser suites against the production build
BASE_URL=https://your-site.vercel.app npm run test:e2e   # the same suites against a deployed site
SUITE=bench npm run test:e2e         # one suite: bench | features | defects | a11y
```

The browser tests need Chrome, Chromium or Edge installed (set `BROWSER_PATH` if it isn't found). `e2e/bench.mjs` is the judge's bench test (status codes, the whole delivery by mouse, keyboard and touch, phone layout), `features.mjs` covers the gali's behaviours and every inner page, `defects.mjs` keeps the audit's defects fixed, and `a11y.mjs` runs axe-core on every page and state plus a throttled-network load.

## Accessibility and performance

- One `h1` per page, landmarks, a skip link, visible focus on everything, and a "you are here" state in the navigation (a "You are lost" tag on a missing page).
- The gali is a roving-tabindex group: Tab enters it once, arrows walk, Enter knocks, `P` peeks, Escape steps back. Everything Jayesh says is announced through a polite live region.
- `prefers-reduced-motion` removes the walking, bobbing and glinting; the walker simply appears at each door.
- Sound is synthesised, off by default, with a visible toggle.
- Fonts are self-hosted by `next/font`. Houses and characters are hand-written SVG, so there are no image files, and nothing tracks anyone.

See [STORY.md](STORY.md) for the project story, credits and AI disclosure.
