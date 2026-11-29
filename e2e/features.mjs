import { blockStorage, doorstep, doorstepText, fakeClock, houseButton, houseOrder, launch, open, reporter, said, sleep } from "./lib.mjs";

const DEMO = "/letters/to-the-old-greenhouse";
const readout = (page) => page.$eval("[data-readout]", (e) => e.textContent).catch(() => "");

/**
 * What makes the gali different: the engine reads each kind of address, the
 * houses say what their real pages say, repeat visits discover more, storage
 * is optional, and every inner page has a working interaction.
 */
export async function features(base) {
  const { check, results } = reporter("features");
  const browser = await launch();

  // ---- The engine reads each kind of address
  const kinds = [
    ["/wp-admin", /locked it/i, "probe"],
    ["/downloads/brochure.pdf", /file, not a page/i, "file"],
    ["/orders/48213", /A number/i, "numeric"],
    ["/2019/05/my-first-post", /dated address/i, "dated"],
    ["/item/3f2504e0-4f89-41d3-9a0c-0305e82c3301", /machine wrote/i, "uuid"],
    ["/PARCELS", /capital letters/i, "case"],
    ["/parcels/oops", /back garden/i, "nested"],
    ["/parcles", /smudged/i, "typo"],
    ["/a/b/c/d/e/f", /parts deep/i, "deep"],
    ["/" + encodeURIComponent("\u{1F400}المول"), /script my pencil can't draw/i, "unicode"],
  ];
  for (const [path, re, name] of kinds) {
    const { page, errors, status } = await open(browser, base, path);
    const text = await readout(page);
    check(`A ${name} address is read as one (${path.slice(0, 28)})`, status === 404 && re.test(text) && errors.length === 0, `${status} ${text.slice(0, 80)} ${errors.join("|")}`);
    await page.close();
  }

  // ---- Layout details
  {
    const a = await open(browser, base, "/ghost");
    check("A single-word address sorts alphabetically between real houses", (await houseOrder(a.page)).slice(0, 4).join(",") === "counter,credits,lot-0,parcels", (await houseOrder(a.page)).join(","));
    const ext = await open(browser, base, "/downloads/brochure.pdf");
    check("A file address shows its extension on the plot", (await ext.page.$eval(".slot-ext", (e) => e.textContent).catch(() => "")) === ".pdf");
    const nested = await open(browser, base, "/parcels/oops");
    const order = await houseOrder(nested.page);
    check("A missing room is a plot in the back garden of the real house", order[order.indexOf("parcels") + 1] === "lot-0", order.join(","));
    const deep = await open(browser, base, "/a/b/c/d/e/f");
    check("A very deep address collapses into a '... more' plot", (await deep.page.$$eval('li.slot[data-type="lot"]', (e) => e.length)) === 4 && /more/.test(await deep.page.$eval('li.slot[data-house="lot-1"] .slot-name', (e) => e.textContent)));
    const same1 = await open(browser, base, "/Ghost");
    check("The same address in other capitals builds the same gali", JSON.stringify(await houseOrder(same1.page)) === JSON.stringify(await houseOrder(a.page)));
    check("The lost door shows a PIN code starting with 404", /PIN 404 \d{3}/.test(await a.page.$eval(".slot-pin", (e) => e.textContent)));
    for (const p of [a.page, ext.page, nested.page, deep.page, same1.page]) await p.close();
  }

  // ---- Different addresses build visibly different galis
  {
    const sigs = [];
    for (const path of ["/ghost", "/lorem/ipsum", "/quokka-stampede", "/xylophone"]) {
      const { page } = await open(browser, base, path);
      sigs.push(await page.$eval('li.slot[data-house^="lot-"]:last-of-type, li.slot[data-type="lot"]', (e) => e.innerHTML.length + e.innerHTML.slice(0, 400)));
      await page.close();
    }
    check("Four different addresses draw four different lots", new Set(sigs).size === 4);
  }

  // ---- Smudged addresses
  {
    const { page } = await open(browser, base, "/asdfgh");
    check("An address that can't be read says so", /No house stands out/.test(await readout(page)));
    check("Jayesh admits he can't read it, on arrival", /smudged|can't read/.test(await said(page)), (await said(page)).slice(0, 80));
    await page.click(houseButton("rates"));
    await sleep(400);
    await page.click("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(1500);
    check("With nothing to go on, any house takes the letter", (await doorstep(page)) === "delivered");
    check("The slip names the house the visitor chose", /Delivered to Postal Rates/.test(await doorstepText(page)));
    check("...and the announcement says what they were after", /You were wondering what things cost/.test(await said(page)), (await said(page)).slice(0, 80));
    await page.close();
  }

  // ---- The doors tell the truth: knock text equals what each real page says
  {
    const { page } = await open(browser, base, DEMO);
    for (const [id, route] of [["counter", "/"], ["parcels", "/parcels"], ["stamps", "/stamps"], ["rates", "/rates"], ["staff", "/staff"], ["credits", "/credits"]]) {
      await page.click(houseButton(id));
      await sleep(250);
      const panel = await doorstepText(page);
      await page.keyboard.press("p");
      await sleep(200);
      const peek = await doorstepText(page);
      await page.keyboard.press("p");
      const real = await (await fetch(base + route)).text();
      const title = (real.match(/<title>([^<]*)<\/title>/) ?? [])[1]?.replace(/&amp;/g, "&").replace(/&#x27;/g, "'");
      const description = (real.match(/<meta name="description" content="([^"]*)"/) ?? [])[1]?.replace(/&amp;/g, "&").replace(/&#x27;/g, "'");
      const h1 = (real.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1]?.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'");
      const titleOk = title && (panel.includes(title.replace(/ · .*$/, "")) || (id === "counter" && /Chhota Dak Ghar/.test(panel)));
      check(`The ${id} door quotes the real page's title and description`, Boolean(titleOk && description && panel.replace(/\s+/g, " ").includes(description)), `title=${title} | desc ok=${panel.includes(description ?? "~")}`);
      check(`The ${id} letterbox shows the real page's h1`, Boolean(h1) && peek.includes(h1), `h1=${h1}`);
    }
    await page.close();
  }

  // ---- Repeat visits: ghosts, known houses, lamps, the mohalla
  {
    const ctx = await browser.createBrowserContext();
    const tab = async (path) => {
      const page = await ctx.newPage();
      const errors = [];
      page.on("console", (m) => {
        if (!m.text().includes("status of 404") && (m.type() === "error" || m.type() === "warning")) errors.push(m.text());
      });
      await page.setViewport({ width: 1440, height: 900 });
      await page.goto(base + path, { waitUntil: "load" });
      await sleep(1300);
      return { page, errors };
    };
    const t1 = await tab("/old-greenhouse");
    check("First visit: no ghost houses, no lamps", (await t1.page.$$('li.slot[data-type="ghost"]')).length === 0 && (await t1.page.$$(".lamp")).length === 0);
    await t1.page.click(houseButton("parcels"));
    await sleep(300);
    await t1.page.reload({ waitUntil: "load" });
    await sleep(1200);
    check("Reloading in the same tab is still the first visit", (await t1.page.evaluate(() => localStorage.getItem("chhotadakghar.visits"))) === "1");

    const t2 = await tab("/second-address");
    check("Second visit: the first address is a ghost house at the far end", (await t2.page.$$eval('li.slot[data-type="ghost"]', (e) => e.length)) === 1, (await houseOrder(t2.page)).join(","));
    check("Second visit: Jayesh recognises you", /You again|remembers you/.test(await said(t2.page)), (await said(t2.page)).slice(0, 70));
    check("Second visit: the letterboxes glint to teach peeking", (await t2.page.$$('li.slot[data-hint="true"]')).length >= 5);
    check("Second visit: the house you knocked on is marked as known", (await t2.page.$eval(houseButton("parcels"), (e) => e.className)).includes("is-lit"));
    await t2.page.click('li.slot[data-type="ghost"] button');
    await sleep(300);
    check("A ghost house remembers the address and when you lost it", /old-greenhouse/.test(await doorstepText(t2.page)) && /You lost this address on/.test(await doorstepText(t2.page)));
    check("Second visit: still no lamps", (await t2.page.$$(".lamp")).length === 0);

    const t3 = await tab("/third-address");
    check("Third visit: the lamps are lit", (await t3.page.$$(".lamp")).length >= 6);
    const teaser = await t3.page.$("[data-mohalla-teaser]");
    check("Third visit: the mohalla appears under the lamps", Boolean(teaser) && (await t3.page.$$eval("[data-mohalla-teaser] .mohalla-house", (e) => e.length)) === 3);
    const href = await t3.page.$eval('[data-mohalla-teaser] a[href^="/api/postcard"]', (a) => a.getAttribute("href")).catch(() => null);
    check("Third visit: the mohalla postcard is a real link", Boolean(href?.startsWith("/api/postcard?t=")), String(href));
    if (href) {
      const res = await fetch(base + href);
      check("The mohalla postcard renders as a PNG", res.status === 200 && (res.headers.get("content-type") ?? "").includes("image/png"), String(res.status));
    }
    const mo = await ctx.newPage();
    await mo.setViewport({ width: 1440, height: 900 });
    await mo.goto(base + "/stamps", { waitUntil: "load" });
    await sleep(1000);
    check("The mohalla page lists every lost address as a house", (await mo.$$eval(".mohalla-house", (e) => e.length)) === 3);
    await mo.click(".mohalla-btn");
    await sleep(200);
    check("Opening a house shows when you lost it", /Lost on/.test(await mo.$eval("#main", (e) => e.textContent)));
    await mo.click("xpath/.//button[contains(., 'Start a fresh mohalla')]");
    await sleep(200);
    check("Erasing the register asks first", /cannot be undone/.test(await mo.$eval("#main", (e) => e.textContent)) && (await mo.$$(".mohalla-house")).length === 3);
    await mo.click("xpath/.//button[contains(., 'Yes, erase')]");
    await sleep(300);
    check("Confirming erases it, and the page shows the empty state", (await mo.$$(".mohalla-house")).length === 0 && Boolean(await mo.$("[data-mohalla-empty]")));
    const t4 = await tab("/fourth-address");
    check("After clearing storage the gali still works, with no ghosts", (await t4.page.$$('li.slot[data-type="ghost"]')).length === 0 && Boolean(await t4.page.$('li.slot[data-selected="true"]')));
    check("No console errors across repeat visits", [t1, t2, t3, t4].every((t) => t.errors.length === 0), [t1, t2, t3, t4].flatMap((t) => t.errors).join(" | "));
    await ctx.close();
  }

  // ---- Storage is optional
  {
    const { page, errors } = await open(browser, base, DEMO, { before: blockStorage });
    await page.click(houseButton("parcels"));
    await sleep(400);
    await page.click("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(1600);
    check("With storage blocked, the whole delivery still works", (await doorstep(page)) === "delivered");
    check("With storage blocked, there are no console errors", errors.length === 0, errors.join(" | "));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/parcels", { before: blockStorage });
    await page.click("xpath/.//button[contains(., 'Plant')]");
    await sleep(300);
    check("With storage blocked, the planter page still works", Boolean(await page.$("#main")));
    await page.close();
  }

  // ---- Navigation says where you are
  {
    for (const path of ["/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
      const { page } = await open(browser, base, path);
      const current = await page.$$eval('header nav a[aria-current="page"]', (a) => a.map((x) => x.getAttribute("href")));
      const bg = await page.$eval(`header nav a[href="${path}"]`, (e) => getComputedStyle(e).backgroundColor);
      check(`Nav marks ${path} as the current page, and only that`, current.length === 1 && current[0] === path && bg !== "rgba(0, 0, 0, 0)", `${JSON.stringify(current)} ${bg}`);
      await page.close();
    }
    const home = await open(browser, base, "/");
    check("The brand link is the current page on the front counter", (await home.page.$eval('header a[href="/"]', (e) => e.getAttribute("aria-current"))) === "page");
    const lost = await open(browser, base, "/parcels/not-a-real-page");
    check("On a missing page nothing is marked current, and a 'You are lost' tag shows", (await lost.page.$$('header [aria-current="page"]')).length === 0 && (await lost.page.$eval("[data-lost]", (e) => getComputedStyle(e).display)) !== "none");
    const trailing = await open(browser, base, "/parcels/");
    check("A real page with a trailing slash is still marked current", (await trailing.page.$$('header nav a[aria-current="page"]')).length === 1);
    for (const p of [home.page, lost.page, trailing.page]) await p.close();
  }

  // ---- The landing page: any address, drawn by the same engine
  {
    const { page, errors } = await open(browser, base, "/");
    check("The landing page draws the demo address as a gali", (await page.$$eval("[data-street-preview] li.slot", (e) => e.length)) === 8);
    await page.click("xpath/.//button[contains(., 'a locked door')]");
    await sleep(300);
    check("Choosing an example redraws the gali for it", /locked it/.test(await page.$eval("[data-street-preview]", (e) => e.textContent)));
    await page.click("[data-street-preview] input", { clickCount: 3 });
    await page.type("[data-street-preview] input", "/parcels");
    await sleep(200);
    check("A real page is recognised, not treated as lost", /That is a real page/.test(await page.$eval("[data-street-preview]", (e) => e.textContent)));
    await page.click("[data-street-preview] input", { clickCount: 3 });
    await page.type("[data-street-preview] input", "my-own-address");
    await sleep(200);
    const walk = await page.$eval("[data-street-preview] a.btn-ink", (a) => a.getAttribute("href"));
    check("'Walk this gali' is a real link to the address", walk === "/my-own-address", walk);
    check("No console errors on the landing page", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // ---- /parcels: the planter
  {
    const { page } = await open(browser, base, "/parcels");
    await page.click("xpath/.//button[contains(@aria-label, 'Mogra jasmine')]");
    await sleep(200);
    await page.click("xpath/.//button[contains(., 'Plant Mogra')]");
    await sleep(300);
    check("Planting puts the packet in the planter", /Mogra jasmine: a seed in the soil/.test(await page.$eval("#main", (e) => e.textContent)));
    await sleep(7000);
    check("The plant grows in real time (a sprout after six seconds)", /Mogra jasmine: sprouting/.test(await page.$eval("#main", (e) => e.textContent)));
    await page.reload({ waitUntil: "load" });
    await sleep(1000);
    check("The planter remembers its plants after a reload", /Mogra jasmine: (sprouting|in leaf)/.test(await page.$eval("#main", (e) => e.textContent)));
    await page.click("xpath/.//button[contains(@aria-label, 'Mogra jasmine')]");
    for (let i = 0; i < 4; i++) await page.click("xpath/.//button[contains(., 'Plant Mogra')]").catch(() => {});
    await sleep(300);
    check("A full planter says so instead of overflowing", /The planter is full/.test(await page.$eval("#main", (e) => e.textContent)) && (await page.$$(".planter-plot svg")).length === 4);
    await page.click("xpath/.//button[contains(., 'Clear the planter')]");
    await sleep(300);
    check("Clearing the planter empties it", /Nothing is planted yet/.test(await page.$eval("#main", (e) => e.textContent)));
    await page.close();
  }

  // ---- /rates: the balance
  {
    const { page } = await open(browser, base, "/rates");
    const add = (name) => page.click(`xpath/.//button[@aria-label='Add one ${name}']`);
    await add("Postcard");
    await add("Postcard");
    await add("Inland letter");
    await sleep(200);
    let main = await page.$eval("#main", (e) => e.textContent);
    check("The price board adds up a parcel", /Total: 4 annas/.test(main) && /4 of 20 tolas/.test(main), main.match(/Total: [^T]*/)?.[0]);
    await page.click("xpath/.//input[@type='checkbox']");
    await sleep(200);
    main = await page.$eval("#main", (e) => e.textContent);
    check("The express fee is added to a parcel that costs something", /Total: 6 annas/.test(main));
    for (let i = 0; i < 3; i++) await add("Speed parcel");
    await sleep(200);
    main = await page.$eval("#main", (e) => e.textContent);
    check("A parcel over the weight limit is refused with the reason", /too heavy for the tube/.test(main));
    await add("Anything with a live gecko inside");
    await sleep(200);
    check("Veena refuses a live gecko, and says why", /Veena refuses anything that wriggles/.test(await page.$eval("#main", (e) => e.textContent)));
    check("The balance is announced to screen readers", Boolean(await page.$('svg[role="img"][aria-label*="tolas"]')));
    await page.close();
  }

  // ---- /staff: the rota reads the visitor's own clock
  {
    const night = await open(browser, base, "/staff", { before: fakeClock(3, 0) });
    check("At 03:00 Jayesh is on shift and the others are asleep", /Jayesh is on shift/.test(await night.page.$eval("[data-rota-summary]", (e) => e.textContent)) && (await night.page.$$('[data-person][data-awake="false"]')).length === 3, await night.page.$eval("[data-rota-summary]", (e) => e.textContent));
    const noon = await open(browser, base, "/staff", { before: fakeClock(12, 0) });
    const text = await noon.page.$eval("[data-rota-summary]", (e) => e.textContent);
    check("At 12:00 Tanuja and Ashwini are on shift, Jayesh is asleep", /Tanuja and Ashwini are on shift/.test(text) && /Jayesh and Veena are asleep/.test(text), text);
    check("The characters change with the hour (eyes close when asleep)", (await noon.page.$eval('[data-person="jayesh"] svg', (s) => s.getAttribute("aria-label"))).includes("asleep"));
    check("The rota has a 'now' marker", Boolean(await noon.page.$("span.bg-airmail")));
    await night.page.close();
    await noon.page.close();
  }

  // ---- /credits
  {
    const { page } = await open(browser, base, "/credits");
    const main = await page.$eval("#main", (e) => e.textContent);
    check("The credits are a receipt with fonts, libraries and the AI disclosure", /Total charged/.test(main) && /Kalam/.test(main) && /Claude Code/.test(main) && /Fonts/.test(main) && /Libraries/.test(main));
    await page.close();
  }

  // ---- Referrer postmark
  {
    const a = await open(browser, base, "/old-link", { referer: "http://news.example.org/some/article?x=1" });
    check("The 404 names the site that sent the visitor", (await a.page.$eval("#main", (e) => e.textContent)).includes("Postmarked from news.example.org"));
    const b = await open(browser, base, "/old-link-2");
    check("No postmark line without a referrer", !(await b.page.$eval("#main", (e) => e.textContent)).includes("Postmarked from"));
    await a.page.close();
    await b.page.close();
  }

  // ---- First screens
  {
    const d = await open(browser, base, DEMO, { width: 1440, height: 900 });
    const r = await d.page.evaluate(() => {
      const box = (sel) => {
        const e = document.querySelector(sel);
        if (!e) return null;
        const b = e.getBoundingClientRect();
        return { top: Math.round(b.top), bottom: Math.round(b.bottom) };
      };
      return { gali: box(".gali"), btn: box("main header a.btn"), vh: innerHeight };
    });
    check("Laptop: the gali is on the first screen with the headline and links", r.gali && r.gali.top < r.vh - 250 && r.btn && r.btn.bottom < r.vh, JSON.stringify(r));
    await d.page.close();
    const m = await open(browser, base, DEMO, { width: 390, height: 844, mobile: true });
    const mr = await m.page.evaluate(() => {
      const gali = document.querySelector(".gali").getBoundingClientRect();
      const btn = document.querySelector("main header a.btn").getBoundingClientRect();
      return { galiTop: Math.round(gali.top), btnBottom: Math.round(btn.bottom), header: Math.round(document.querySelector("header").getBoundingClientRect().height), vh: innerHeight };
    });
    check("Phone: the recovery button and the top of the gali are on the first screen", mr.btnBottom < mr.vh && mr.galiTop < mr.vh - 80, JSON.stringify(mr));
    check("Phone: the header is compact", mr.header < 150, `${mr.header}px`);
    await m.page.close();

    // The brief: someone who ignores everything must still spot the way home. At 360px,
    // the 404's Home link is on the first screen and nothing (guide, dock) sits on top of it.
    for (const path of [DEMO, "/deep/missing/route"]) {
      const s = await open(browser, base, path, { width: 360, height: 740, mobile: true });
      const home = await s.page.evaluate(() => {
        const link = [...document.querySelectorAll('main a[href="/"]')].find((a) => a.getBoundingClientRect().height > 0);
        if (!link) return { found: false };
        const b = link.getBoundingClientRect();
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return { found: true, bottom: Math.round(b.bottom), vh: innerHeight, uncovered: Boolean(hit && (hit === link || link.contains(hit))), text: link.textContent.trim() };
      });
      check(`360px ${path}: Home is on the first screen and not covered`, home.found && home.bottom <= home.vh && home.uncovered, JSON.stringify(home));
      await s.page.close();
    }
  }

  await browser.close();
  return results;
}
