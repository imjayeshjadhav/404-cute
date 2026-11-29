import { launch, open, reporter, said, sleep } from "./lib.mjs";

const noteText = (page) => page.$eval("#tenant-note", (e) => e.textContent).catch(() => "");

/**
 * What makes the dead letter desk different: smudged addresses, notes built
 * from the address, once-per-tab visit counting, the lamp note for screen
 * readers, the Burrow Map, the first screens, and the referrer postmark.
 */
export async function features(base) {
  const { check, results } = reporter("features");

  // Smudged (unreadable) address, then the Burrow Map.
  {
    const browser = await launch();
    const { page, errors, status } = await open(browser, base, "/asdfgh");
    const main = await page.$eval("#main", (e) => e.textContent);
    check("An unreadable address still returns 404", status === 404);
    check("The wall says the letter is smudged", main.includes("Smudged! Which fits you?"));
    check("The envelope shows a smudged address", main.includes("Smudged beyond reading"));
    check("Drawers say who they are for", /looking for something to buy or find/i.test(main) && /wondering what things cost/i.test(main));
    check("No pencil-circled guess on a smudged letter", (await page.$$('[data-drawer] svg path.pencil-draw')).length === 0);
    check("Marlo asks what the visitor was after", (await said(page)).includes("Smudged beyond reading"), (await said(page)).slice(0, 80));
    await page.click('[data-drawer="parcels"]');
    await sleep(2800);
    const line = await said(page);
    check("Choosing by intent delivers", line.includes("You were looking for something to buy or find? Then Seeds & Parcels it is"), line.slice(0, 90));
    const caption = await page.$eval('[aria-label="Forwarding slip"] figcaption', (e) => e.textContent).catch(() => "");
    check("The map caption gives directions in words", caption.includes("Dead letter desk") && caption.includes("Seeds & Parcels"), caption);
    const links = await page.$$eval('[aria-label="Forwarding slip"] a.map-chamber', (a) => a.map((x) => x.getAttribute("href")));
    check("Every map chamber is a real link", links.length === 6 && links.includes("/rates"), links.join(","));
    await page.click('[aria-label="Forwarding slip"] a.map-chamber[href="/rates"]');
    await page.waitForNavigation({ waitUntil: "load" }).catch(() => {});
    check("Clicking a map chamber navigates there", page.url().endsWith("/rates"), page.url());
    check("No console errors", errors.length === 0, errors.join(" | "));
    await browser.close();
  }

  // Notes come from the address.
  {
    const browser = await launch();
    const notes = [];
    for (const path of ["/foo/bar-baz", "/lorem/ipsum-dolor", "/quokka-stampede"]) {
      const { page } = await open(browser, base, path);
      await page.click("button[data-lamp-toggle]");
      await sleep(1100);
      notes.push(await noteText(page));
      await page.close();
    }
    check("Three invented addresses give three different notes", new Set(notes).size === 3);
    check("Notes use words from the address", /bar|baz|foo/.test(notes[0]) && /lorem|ipsum|dolor/.test(notes[1]) && /quokka|stampede/.test(notes[2]));
    await browser.close();
  }

  // Visits are counted per tab, not per reload.
  {
    const browser = await launch();
    const visits = (page) => page.evaluate(() => localStorage.getItem("underburrow.visits"));
    const a = await open(browser, base, "/qq/one-two");
    const first = await visits(a.page);
    await a.page.reload({ waitUntil: "load" });
    await sleep(800);
    await a.page.reload({ waitUntil: "load" });
    await sleep(800);
    check("Two reloads in one tab stay one visit", first === "1" && (await visits(a.page)) === "1");
    await a.page.goto(base + "/another/missing/place", { waitUntil: "load" });
    await sleep(800);
    check("A second invented address in the same tab is the same visit", (await visits(a.page)) === "1");
    const b = await open(browser, base, "/letters/to-the-old-greenhouse");
    check("A fresh tab is visit 2 and earns a stamp", (await visits(b.page)) === "2" && (await b.page.evaluate(() => localStorage.getItem("underburrow.stamps"))).includes("lost-again"));
    check("Marlo greets a returning visitor", (await said(b.page)).includes("Two lost letters"), (await said(b.page)).slice(0, 60));
    const c = await open(browser, base, "/asdfgh/xyz");
    check("A returning visitor is still greeted on a smudged address", (await said(c.page)).includes("Our regular"), (await said(c.page)).slice(0, 70));
    await browser.close();
  }

  // The lamp note reaches screen readers.
  {
    const browser = await launch();
    const { page } = await open(browser, base, "/letters/to-the-old-greenhouse");
    await page.click("button[data-lamp-toggle]");
    await sleep(1200);
    const live = await said(page);
    check("The live region announces the note", live.includes("Note from the page that moved out"), live.slice(0, 110));
    check("The letter is described by the note", (await page.$eval('[aria-label^="Lost letter"]', (e) => e.getAttribute("aria-describedby"))) === "tenant-note");
    const tree = await page.accessibility.snapshot({ interestingOnly: false });
    const find = (n) => (n.role === "button" && /^Lost letter/.test(n.name || "") ? n : (n.children || []).map(find).find(Boolean));
    const btn = find(tree);
    check("The accessibility tree carries the note", Boolean(btn?.description && btn.description.length > 20), (btn?.description ?? "").slice(0, 70));
    await browser.close();
  }

  // First screens.
  {
    const browser = await launch();
    const d = await open(browser, base, "/letters/to-the-old-greenhouse", { width: 1440, height: 900 });
    const r = await d.page.evaluate(() => {
      const box = (sel) => {
        const e = document.querySelector(sel);
        if (!e) return null;
        const b = e.getBoundingClientRect();
        return { top: Math.round(b.top), bottom: Math.round(b.bottom) };
      };
      return { map: box("figure svg"), letter: box('[aria-label^="Lost letter"]'), wall: box('[data-drawer="parcels"]'), vh: innerHeight };
    });
    check("Laptop first screen: the map is visible", r.map && r.map.bottom <= r.vh, JSON.stringify(r.map));
    check("Laptop first screen: the letter's address is visible", r.letter && r.letter.top < r.vh - 150, JSON.stringify(r.letter));
    check("Laptop first screen: the drawers are visible", r.wall && r.wall.top < r.vh - 60, JSON.stringify(r.wall));
    await d.page.close();

    const m = await open(browser, base, "/letters/to-the-old-greenhouse", { width: 390, height: 844, mobile: true });
    const mr = await m.page.evaluate(() => {
      const marlo = document.querySelector('svg[aria-label^="Marlo"]').getBoundingClientRect();
      const btn = [...document.querySelectorAll("a.btn")].find((a) => a.textContent.includes("Go to Seeds")).getBoundingClientRect();
      return { marloBottom: Math.round(marlo.bottom), btnBottom: Math.round(btn.bottom), header: Math.round(document.querySelector("header").getBoundingClientRect().height), vh: innerHeight };
    });
    check("Phone: the header and nav fit in one compact block", mr.header < 140, `header ${mr.header}px`);
    check("Phone: Marlo is on the first screen", mr.marloBottom <= mr.vh + 10, JSON.stringify(mr));
    check("Phone: the main recovery button is on the first screen", mr.btnBottom <= mr.vh, `button bottom ${mr.btnBottom} of ${mr.vh}`);
    await m.page.tap('[aria-label^="Lost letter"]');
    await sleep(1300);
    const y1 = await m.page.evaluate(() => scrollY);
    await m.page.tap('[data-drawer="parcels"]');
    await sleep(3000);
    const slip = await m.page.evaluate(() => {
      const s = document.getElementById("forwarding-slip").getBoundingClientRect();
      return { top: Math.round(s.top), bottom: Math.round(s.bottom), vh: innerHeight };
    });
    check("Phone: picking up the letter scrolls the drawers into view", y1 > 200, `scrollY ${y1}`);
    check("Phone: delivering scrolls the forwarding slip into view", slip.top < slip.vh && slip.bottom > 0, JSON.stringify(slip));
    await browser.close();
  }

  // The navigation says where you are.
  {
    const browser = await launch();
    for (const path of ["/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
      const { page } = await open(browser, base, path);
      const current = await page.$$eval('header nav a[aria-current="page"]', (a) => a.map((x) => x.getAttribute("href")));
      check(`Nav marks ${path} as the current page, and only that`, current.length === 1 && current[0] === path, JSON.stringify(current));
      const bg = await page.$eval(`header nav a[href="${path}"]`, (e) => getComputedStyle(e).backgroundColor);
      check(`Nav highlights ${path} visibly`, bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent", bg);
      await page.close();
    }
    const home = await open(browser, base, "/");
    check("The brand link is marked as current on the front counter", (await home.page.$eval('header a[href="/"]', (e) => e.getAttribute("aria-current"))) === "page");
    check("No nav item is marked on the front counter", (await home.page.$$('header nav a[aria-current="page"]')).length === 0);
    const lost = await open(browser, base, "/parcels/not-a-real-page");
    check("Nothing is marked current on a missing page", (await lost.page.$$('header [aria-current="page"]')).length === 0);
    const html = await (await fetch(base + "/rates")).text();
    check("The current page is already marked in the server HTML", /aria-current="page"[^>]*>[\s\S]{0,400}Postal Rates|href="\/rates"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/rates"/.test(html));
    await browser.close();
  }

  // Referrer postmark.
  {
    const browser = await launch();
    const a = await open(browser, base, "/old-link", { referer: "http://news.example.org/some/article?x=1" });
    check("The postmark names the site that sent the visitor", (await a.page.$eval("#main", (e) => e.textContent)).includes("Postmarked from news.example.org"));
    const b = await open(browser, base, "/old-link-2");
    check("No postmark line without a referrer", !(await b.page.$eval("#main", (e) => e.textContent)).includes("Postmarked from"));
    await browser.close();
  }

  return results;
}
