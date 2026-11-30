# The story

## Theme

*The Pocket Post Office (Cute):* a tiny postal worker has a letter addressed to a page that moved. Design a friendly lost-and-found counter where the visitor can help with one delivery and get directions home. Strawberry ink, butter-yellow paper, scalloped stamps and pencilled addresses.

## The idea

A 404 page is a letter that couldn't be delivered, so I built the little post office it comes back to: **Chhota Dak Ghar** (Hindi for "the little post office"), on Gali No. 404, in an Indian town of narrow lanes, jharokhas, marigold garlands and chai.

The guide is **Jayesh**, a star-nosed mole and the night-shift *dakiya* (postman). Star-nosed moles can barely see; they read the world with the pink feelers on their noses. That gave Jayesh his job and his voice: he reads addresses *by nose*, which is exactly what a 404 page should do with a mistyped URL.

When you land on a missing page, **your address becomes a gali (a lane)**. Every real page of the website is a house. The part of your address that doesn't exist is an empty plot, and your letter's own door is still standing in it, with a toran (marigold garland) left behind by whoever lived there. You walk the lane with Jayesh, knock on the doors to hear what each real page is, peek through the brass letterboxes to read its first line, and hand the letter to the house that takes it. The slip gives you the way home.

What makes it ours:

- **The lane is built from your actual URL.** Each path segment, each real prefix, each word, spelling mistake and capital letter, and the *kind* of address (a file, a number, an old dated blog path, a locked-door path, a very deep one) changes what is drawn and what Jayesh says. The same address always makes the same lane; different addresses make visibly different ones.
- **The doors tell the truth.** What a house says when you knock is what its real page says, from one shared source, and a test checks they agree. When Jayesh claims a word matches a page, he quotes the string that really appears there.
- **It is honest when it can't read.** An address like `/asdfgh` is "smudged beyond reading": no guess is faked, and any house can take the letter.
- **It remembers, a little.** Your second visit shows the addresses you lost before as ghost houses at the end of the lane, and your third lights the lamps and gathers every lost address into your own *mohalla* (neighbourhood), which you can turn into a postcard. All of it lives only in your browser, and nothing depends on it.
- Someone who skips all of it still gets, in plain server-rendered words (also in Hindi and Marathi), what happened and where to go, plus a text directory of every door under "More ways home".

**And a short story to play, if you want it: the letter for the Old Greenhouse.** The demo letter is addressed to the Old Greenhouse's old address. You walk it down that gali and it comes back: *it moved, with no forwarding address.* Four staff run the post office in shifts (Tanuja from 06:00, Ashwini from 10:00, Veena from 14:00, Jayesh from 18:00, by your own clock), and three of them each hold one line of the new address, behind a small puzzle on their page: Tanuja's riddle in the register at Your Mohalla gives the lane, Ashwini's tomato gives the house number when it sprouts, and Veena reads the PIN only when her balance shows exactly seven tolas. You write the address on the envelope, and it becomes a brand-new gali (another real 404) with the Old Greenhouse lit at the end. You knock, peek, and hand the letter over; whoever is on shift says something, and whoever is asleep has left a note. Whoever is on shift is also the one guiding you, in the bottom-right corner and in the gali, so there is always one voice.

## Art direction

Strawberry-ink linework on butter paper, scalloped stamps, pencilled addresses and airmail stripes, as the brief asks. Everything is hand-written SVG and CSS: the houses (tiled roofs, chhatri domes, haveli parapets, jharokhas, toran, diyas and rangoli on the doorstep) are generated from numbers, the perforations are a CSS mask, the paper grain is an SVG noise filter, and the sounds are synthesised. Type: Young Serif for headings, Atkinson Hyperlegible for reading, Gochi Hand for anything pencilled, and Kalam for the Hindi signage.

## How I built it

Next.js 16 (App Router) with TypeScript and Tailwind CSS 4. One app, no separate backend, no database:

- The 404 page is a server component that reads the requested path (passed on by `proxy.ts`), runs the street engine, and renders the lane, the explanation and the directory into the first HTML.
- The engine (`lib/street/`) is pure and unit tested; the walking, knocking and peeking are a code-split client component.
- Two route handlers provide the sorting API and the postcards. The postcard route validates its input, shows characters its fonts can't draw as escapes instead of crashing, caches, and is rate limited.
- The story is a pure, unit-tested model (`lib/journey-model.ts`) with every line of dialogue in one file (`lib/story.ts`); progress is kept only in the visitor's browser.
- I measured before optimising: the first version kept a phone's CPU busy on an idle 404 (about 1.1 s of work every 3 s, CPU slowed 4x), because every house's letterbox and lamp animated forever. Now only the door you stand at animates, a few times; the animation library was removed; a knock re-renders only the doors that changed. An idle 404 now does about 30 ms of work in 3 s, and no step of the walk takes longer than about 70 ms.
- Browser tests (puppeteer-core and axe-core) drive the real production build, and the same suites run against the live site.

## Credits

| Asset | By | Licence |
| --- | --- | --- |
| Young Serif | Bartłomiej Różycki | SIL OFL 1.1 |
| Atkinson Hyperlegible | Braille Institute of America | SIL OFL 1.1 |
| Gochi Hand | Huerta Tipográfica | SIL OFL 1.1 |
| Kalam | Indian Type Foundry | SIL OFL 1.1 |
| Next.js / React | Vercel / Meta | MIT |
| Tailwind CSS | Tailwind Labs | MIT |
| puppeteer-core, axe-core, tsx (tests only) | their authors | Apache-2.0, MPL-2.0, MIT |

All illustrations and sounds were made for this project. No stock images, audio files or trackers. (An early version used the Motion animation library; it was removed.)

## AI disclosure

I used three AI tools. Each had a different job, and I made the decisions.

**1. ChatGPT (OpenAI): ideation and prompt support**
- Brainstormed early directions for the "Pocket Post Office" theme.
- Helped me write and sharpen the prompts I then gave to Claude Code, so the requests were specific and testable.

**2. Claude Code with Claude Opus: exploring and planning**
- Explored concept options and helped me choose the "Street of Doors" idea: the missing URL becomes a lane of houses.
- Planned the architecture: a pure street engine separate from the UI, how the 404 returns a real status, and how the story game would work.
- Planned the design direction (strawberry ink, butter paper, Indian town setting) and audited the finished build against the judging rubric.

**3. Claude Code with Claude Sonnet 5.5: deterministic implementation**
- Wrote the Next.js 16 and TypeScript code: the street engine, `proxy.ts`, the route handlers, and the rate limiting and hardening.
- Wrote the hand-made SVG houses and characters, the copy, the story game's dialogue and puzzles, and the Hindi and Marathi text on the 404.
- Wrote the unit tests and the puppeteer and axe-core browser tests, and ran the performance measurements and fixes.

**What was human:**
- I chose the concept and the Indian setting.
- I named the cast and made the deploy decisions.
- I reviewed and directed all AI output, and I'm responsible for the result.
- No AI-generated images or audio are used. Every illustration and sound is made from code.

The Hindi and Marathi lines should be checked by a native reader before submitting.

## Who did what

| Work | Done by | Tools |
| --- | --- | --- |
| Concept choice, the Indian setting and the cast's names, deploy decisions | Me | none |
| Ideation and prompt writing | Me with ChatGPT | ChatGPT |
| Exploring and planning (concept, architecture, design direction, rubric audit) | Me with Claude Code | Claude Opus |
| Design system, engine, code, illustrations, copy | Me with Claude Code | Claude Sonnet 5.5 |
| Testing (status codes, keyboard, touch, phone, reduced motion, accessibility, hardening) | Me with Claude Code | Claude Sonnet 5.5, curl, puppeteer-core, axe-core |
