# The story

## Theme

*The Pocket Post Office (Cute):* a tiny postal worker has a letter for a page that moved. Design a friendly lost-and-found counter where the visitor can help with one delivery and get directions home.

## The idea

A 404 page is a letter that couldn't be delivered. So we built the post office it comes back to.

**Marlo** is a star-nosed mole who works the night shift at the Underburrow dead letter desk. Star-nosed moles can barely see, but they feel the world through 22 pink feelers on the end of the nose. That gave Marlo a job and a voice: Marlo reads smudged addresses *by nose*, which is exactly what a 404 page should do with a mistyped URL.

When you land on a missing page, Marlo hands you the letter with your broken address pencilled on it and circles a guess on the pigeonhole wall. The guess is real: the server fuzzy-matches the address against the site's pages. Every pigeonhole is a real page, so helping with the delivery *is* the way home. Hold the letter to Marlo's lamp and you'll find a note from the page that moved out. It's a different note on your second visit, and on your third Marlo recognises you and gives you a stamp for your album.

Someone who skips all of it still sees, in plain words and without JavaScript, what happened and where to go next.

## Art direction

Strawberry ink on butter-yellow paper, scalloped stamps, pencilled addresses and airmail stripes. Everything is hand-written SVG and CSS:
- the perforations are a CSS mask;
- the paper grain is an SVG noise filter;
- the postmarks are text on a circular path;
- the stamp sounds are synthesised.

Type: Young Serif for headings, Atkinson Hyperlegible for reading, and Gochi Hand for anything written in pencil.

## How we built it

Next.js 16 (App Router) with TypeScript, Tailwind CSS 4 and Motion. It is one app, with no separate backend:
- The 404 page is a server component that reads the requested path (passed along by `proxy.ts`) and sorts it.
- Two route handlers provide the sorting API and the postcard image.
- The interactive counter is a code-split client component with drag, keyboard and touch support, and a reduced-motion path.

## Credits

| Asset | By | Licence |
| --- | --- | --- |
| Young Serif | Bartłomiej Różycki | SIL OFL 1.1 |
| Atkinson Hyperlegible | Braille Institute of America | SIL OFL 1.1 |
| Gochi Hand | Huerta Tipográfica | SIL OFL 1.1 |
| Next.js / React | Vercel / Meta | MIT |
| Motion | Motion Division | MIT |
| Tailwind CSS | Tailwind Labs | MIT |

All illustrations and sounds were made for this project. No stock images, audio files or trackers.

## AI disclosure

We used **Claude Code (Anthropic)** as a design partner and pair programmer. It helped with:
- concept options;
- design direction;
- writing the Next.js code, SVG illustrations and copy;
- the automated browser tests.

The team chose the concept, directed and reviewed the work, and is responsible for the result. No AI-generated images or audio are used.

## Who did what

| Work | Done by | Tools |
| --- | --- | --- |
| Concept choice, host and deploy decisions | Team | — |
| Design system, code, illustrations, copy | Team with Claude Code | Claude Code |
| Testing (status codes, keyboard, drag, phone, reduced motion) | Team with Claude Code | curl, puppeteer-core |

*Edit this table so it reflects your team's actual contributions before submitting.*
