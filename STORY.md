# The story

## Theme

*The Pocket Post Office (Cute):* a tiny postal worker has a letter addressed to a page that moved. Design a friendly lost-and-found counter where the visitor can help with one delivery and get directions home. Strawberry ink, butter-yellow paper, scalloped stamps and pencilled addresses.

## The idea

A 404 page is a letter that couldn't be delivered, so we built the little post office it comes back to: **Chhota Dak Ghar** (Hindi for "the little post office"), on Gali No. 404, in an Indian town of narrow lanes, jharokhas, marigold garlands and chai.

The guide is **Jayesh**, a star-nosed mole and the night-shift *dakiya* (postman). Star-nosed moles can barely see; they read the world with the pink feelers on their noses. That gave Jayesh his job and his voice: he reads addresses *by nose*, which is exactly what a 404 page should do with a mistyped URL.

When you land on a missing page, **your address becomes a gali (a lane)**. Every real page of the website is a house. The part of your address that doesn't exist is an empty plot, and your letter's own door is still standing in it, with a toran (marigold garland) left behind by whoever lived there. You walk the lane with Jayesh, knock on the doors to hear what each real page is, peek through the brass letterboxes to read its first line, and hand the letter to the house that takes it. The slip gives you the way home.

What makes it ours:

- **The lane is built from your actual URL.** Each path segment, each real prefix, each word, spelling mistake and capital letter, and the *kind* of address (a file, a number, an old dated blog path, a locked-door path, a very deep one) changes what is drawn and what Jayesh says. The same address always makes the same lane; different addresses make visibly different ones.
- **The doors tell the truth.** What a house says when you knock is what its real page says, from one shared source, and a test checks they agree. When Jayesh claims a word matches a page, he quotes the string that really appears there.
- **It is honest when it can't read.** An address like `/asdfgh` is "smudged beyond reading": no guess is faked, and any house can take the letter.
- **It remembers, a little.** Your second visit shows the addresses you lost before as ghost houses at the end of the lane, and your third lights the lamps and gathers every lost address into your own *mohalla* (neighbourhood), which you can turn into a postcard. All of it lives only in your browser, and nothing depends on it.
- Someone who skips all of it still gets, in plain server-rendered words, what happened and where to go, plus a text directory of every door.

## Art direction

Strawberry-ink linework on butter paper, scalloped stamps, pencilled addresses and airmail stripes, as the brief asks. Everything is hand-written SVG and CSS: the houses (tiled roofs, chhatri domes, haveli parapets, jharokhas, toran, diyas and rangoli on the doorstep) are generated from numbers, the perforations are a CSS mask, the paper grain is an SVG noise filter, and the sounds are synthesised. Type: Young Serif for headings, Atkinson Hyperlegible for reading, Gochi Hand for anything pencilled, and Kalam for the Hindi signage.

## How we built it

Next.js 16 (App Router) with TypeScript, Tailwind CSS 4 and Motion. One app, no separate backend:

- The 404 page is a server component that reads the requested path (passed on by `proxy.ts`), runs the street engine, and renders the lane, the explanation and the directory into the first HTML.
- The engine (`lib/street/`) is pure and unit tested; the walking, knocking and peeking are a code-split client component.
- Two route handlers provide the sorting API and the postcards. The postcard route validates its input, shows characters its fonts can't draw as escapes instead of crashing, caches, and is rate limited.
- Browser tests (puppeteer-core and axe-core) drive the real production build.

## Credits

| Asset | By | Licence |
| --- | --- | --- |
| Young Serif | Bartłomiej Różycki | SIL OFL 1.1 |
| Atkinson Hyperlegible | Braille Institute of America | SIL OFL 1.1 |
| Gochi Hand | Huerta Tipográfica | SIL OFL 1.1 |
| Kalam | Indian Type Foundry | SIL OFL 1.1 |
| Next.js / React | Vercel / Meta | MIT |
| Motion | Motion Division | MIT |
| Tailwind CSS | Tailwind Labs | MIT |
| puppeteer-core, axe-core, tsx (tests only) | their authors | Apache-2.0, MPL-2.0, MIT |

All illustrations and sounds were made for this project. No stock images, audio files or trackers.

## AI disclosure

We used **Claude Code (Anthropic)** as a design partner and pair programmer. It helped with:
- concept options and the choice of the Street of Doors;
- design direction;
- writing the Next.js code, the street engine, the SVG illustrations and the copy;
- the unit and browser tests, and auditing the build against the judging rubric.

The team chose the concept and the Indian setting, directed and reviewed the work, and is responsible for the result. No AI-generated images or audio are used.

## Who did what

| Work | Done by | Tools |
| --- | --- | --- |
| Concept choice, the Indian setting and the cast's names, deploy decisions | Team | none |
| Design system, engine, code, illustrations, copy | Team with Claude Code | Claude Code |
| Testing (status codes, keyboard, touch, phone, reduced motion, accessibility, hardening) | Team with Claude Code | curl, puppeteer-core, axe-core |

*Edit this table so it reflects your team's actual contributions before submitting.*
