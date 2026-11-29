import { doorstep, doorstepText, houseButton, houseOrder, launch, open, overflowing, reporter, said, selectedHouse, sleep } from "./lib.mjs";

const DEMO = "/letters/to-the-old-greenhouse";

/**
 * The judge's bench test: invented URLs return a real 404 with a custom page;
 * the recovery link works from a fresh tab; the whole delivery works by mouse,
 * by keyboard alone and by touch; nothing logs console errors.
 */
export async function bench(base) {
  const { check, results } = reporter("bench");
  const browser = await launch();

  // Status codes for odd and ordinary addresses.
  for (const [path, want] of [
    ["/", 200], ["/parcels", 200], ["/stamps", 200], ["/rates", 200], ["/staff", 200], ["/credits", 200],
    ["/favicon.ico", 200], ["/icon.svg", 200],
    ["/parcels/", 200], ["/ghost/", 404], ["/deep/lost/page/", 404], ["/ghost?x=1", 404], ["/index.php", 404],
    [DEMO, 404], ["/zzqq", 404], ["/a/b/c/d.html", 404], ["/PARCELS", 404], ["/parcels/extra", 404],
    ["/api/nope", 404], ["/%zz", 404], ["/<script>alert(1)</script>", 404], ["/wp-admin", 404],
    ["/" + "x".repeat(3000), 404], ["/%F0%9F%90%80%D8%A7%D9%84%D9%85%D9%88%D9%84", 404],
  ]) {
    const res = await fetch(base + encodeURI(path).replace("%25zz", "%zz"), { redirect: "manual" });
    check(`HTTP ${want} for ${path.slice(0, 40)}`, res.status === want, String(res.status));
  }

  // Every stylesheet and script a nested 404 page asks for must load (root-relative assets).
  {
    const html = await (await fetch(base + "/deep/nested/missing-route")).text();
    const assets = [...new Set([...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+\.(?:css|js))"/g)].map((m) => m[1]))];
    const bad = [];
    for (const a of assets) {
      const r = await fetch(base + a);
      if (r.status !== 200) bad.push(`${a} ${r.status}`);
    }
    check(`All ${assets.length} CSS and JS files on a nested 404 load with 200`, assets.length > 0 && bad.length === 0, bad.join(", "));
  }
  for (const p of ["/", "/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
    const cacheControl = (await fetch(base + p)).headers.get("cache-control") ?? "";
    check(`${p} is prerendered and cacheable (not served no-store)`, !cacheControl.includes("no-store"), cacheControl);
  }
  const html = await (await fetch(base + "/api/nope")).text();
  check("A mistyped API path shows the address that was asked for", html.includes("/api/nope"));
  const scriptHtml = await (await fetch(base + "/%3Cscript%3Ealert(1)%3C/script%3E")).text();
  check("Markup in an address is escaped, not executed", !scriptHtml.includes("<script>alert(1)</script>"));

  // Desktop, by mouse: the whole delivery.
  {
    const { page, errors, status } = await open(browser, base, DEMO);
    check("404 status on direct load", status === 404, String(status));
    const again = await page.reload({ waitUntil: "load" });
    check("404 status on reload", again.status() === 404, String(again.status()));
    await sleep(900);
    check("No 'Go back' button in a fresh tab", !(await page.$("xpath/.//button[contains(., 'Go back')]")));
    check("The street starts with the walker at the letter's door", (await selectedHouse(page)) === "lot-1", String(await selectedHouse(page)));
    check("The houses are in alphabetical order with the lost plots in between", JSON.stringify(await houseOrder(page)) === JSON.stringify(["counter", "credits", "lot-0", "lot-1", "parcels", "rates", "staff", "stamps"]), (await houseOrder(page)).join(","));

    await page.click(houseButton("rates"));
    await sleep(500);
    check("Clicking a house walks there and knocks", (await selectedHouse(page)) === "rates" && (await doorstep(page)) === "knocked");
    const knockText = await doorstepText(page);
    check("Knocking shows the real page's title, description and what you can do there", /Postal Rates/.test(knockText) && /Weigh things on Veena/.test(knockText) && /What you can do here/.test(knockText));

    await page.click("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(400);
    const nudge = await page.$eval("[data-nudge]", (e) => e.textContent).catch(() => "");
    check("The wrong house sends you on, saying which way and why", /Not ours/.test(nudge) && /Seeds & Parcels/.test(nudge) && /door/.test(nudge) && /greenhouse/.test(nudge), nudge.slice(0, 140));

    await page.click(houseButton("parcels"));
    await sleep(500);
    await page.keyboard.press("p");
    await sleep(300);
    const peek = await doorstepText(page);
    check("P peeks through the letterbox: the page's own heading and first sentence", /Through the letterbox/.test(peek) && /Seeds & Parcels/.test(peek) && /Anything that might sprout in transit comes here\./.test(peek));

    await page.click("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(1800);
    check("The right house takes the letter: one delivery slip", (await doorstep(page)) === "delivered" && (await doorstepText(page)).includes("Delivered to Seeds & Parcels"));
    const visible = await page.evaluate(() => {
      const re = /delivered/i;
      const texts = [];
      const walker = document.createTreeWalker(document.querySelector("[data-gali]"), NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || el.closest(".sr-only") || el.closest("[aria-hidden='true']")) continue;
        if (re.test(n.textContent)) texts.push(n.textContent.trim().slice(0, 40));
      }
      return texts;
    });
    check("Exactly one visible delivery confirmation (no duplicates)", visible.length === 1, JSON.stringify(visible));
    const slip = await page.$eval("[data-doorstep] a.btn-ink", (a) => a.getAttribute("href")).catch(() => null);
    check("The slip links to the real page", slip === "/parcels", String(slip));
    check("The slip gives directions home in doors", /Directions home/.test(await doorstepText(page)) && /doors to the left/.test(await doorstepText(page)));
    check("The slip offers a postcard", Boolean(await page.$('[data-doorstep] a[href^="/api/postcard"]')));
    await page.click("[data-doorstep] a.btn-ink");
    await page.waitForNavigation({ waitUntil: "load" }).catch(() => {});
    check("The recovery link navigates to the real page", page.url().endsWith("/parcels"), page.url());
    check("No console errors (mouse)", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Keyboard only, from the top of the page.
  {
    const { page, errors } = await open(browser, base, "/staff/the-mole-who-left");
    let reached = false;
    let ring = false;
    const order = [];
    for (let i = 0; i < 40 && !reached; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const a = document.activeElement;
        const cs = getComputedStyle(a);
        return { label: (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 30), inGali: Boolean(a.closest("[data-gali] li.slot")), ring: cs.outlineStyle !== "none" && cs.outlineWidth !== "0px" };
      });
      order.push(info.label);
      if (info.inGali) {
        reached = true;
        ring = info.ring;
      }
    }
    check("The gali is reachable by Tab, in a sensible order", reached, `${order.length} tabs: ${order.slice(0, 9).join(" > ")}`);
    check("The focused door shows a visible focus ring", ring);
    const start = await selectedHouse(page);
    await page.keyboard.press("ArrowRight");
    await sleep(500);
    check("ArrowRight walks to the next door", (await selectedHouse(page)) !== start);
    await page.keyboard.press("ArrowLeft");
    await sleep(500);
    check("ArrowLeft walks back", (await selectedHouse(page)) === start);
    await page.keyboard.press("End");
    await sleep(500);
    check("End walks to the last door", (await selectedHouse(page)) === (await houseOrder(page)).at(-1));
    await page.keyboard.press("Home");
    await sleep(500);
    check("Home walks to the corner", (await selectedHouse(page)) === "counter");
    await page.keyboard.press("Enter");
    await sleep(400);
    check("Enter knocks", (await doorstep(page)) === "knocked");
    await page.keyboard.press("Escape");
    await sleep(200);
    check("Escape steps back from the door", (await doorstep(page)) === "arrived");
    // staff sorts after stamps? deliver by keyboard to the staff house: walk there with the arrow keys.
    const order2 = await houseOrder(page);
    const target = order2.indexOf("staff");
    for (let i = 0; i < target; i++) await page.keyboard.press("ArrowRight");
    await sleep(400);
    check("Arrow keys reach the staff house", (await selectedHouse(page)) === "staff");
    await page.keyboard.press("Enter");
    await sleep(300);
    // keyboard-activate the hand-over button
    await page.focus("xpath/.//button[contains(., 'Hand the letter over')]");
    await page.keyboard.press("Enter");
    await sleep(1800);
    check("A keyboard-only visitor can deliver the letter", (await doorstep(page)) === "delivered", await said(page));
    check("The delivery is announced to screen readers", /Delivered to Meet the Staff/.test(await said(page)), (await said(page)).slice(0, 60));
    check("No console errors (keyboard)", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Phone, touch, reduced motion.
  {
    const { page, errors, status } = await open(browser, base, "/zz/nonsense-here", { width: 360, height: 780, mobile: true, reduce: true });
    check("Phone: 404 status", status === 404);
    const x = await page.evaluate(() => {
      window.scrollTo(200, window.scrollY);
      const sx = window.scrollX;
      window.scrollTo(0, window.scrollY);
      return sx;
    });
    const over360 = await overflowing(page);
    check("Phone: nothing clipped or scrolling sideways at 360px", x === 0 && over360.length === 0, `scrollX ${x} ${over360.join("; ")}`);
    await page.tap(houseButton("rates"));
    await sleep(600);
    check("Phone: tapping a door knocks (reduced motion)", (await doorstep(page)) === "knocked");
    await page.tap("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(1500);
    check("Phone: any house takes a letter the engine can't read", (await doorstep(page)) === "delivered", (await said(page)).slice(0, 80));
    check("Phone: no console errors", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Every real page on a phone.
  for (const p of ["/", "/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
    const { page, errors, status } = await open(browser, base, p, { width: 360, height: 780, mobile: true });
    const x = await page.evaluate(() => {
      window.scrollTo(200, window.scrollY);
      const sx = window.scrollX;
      window.scrollTo(0, window.scrollY);
      return sx;
    });
    const over = await overflowing(page);
    check(`${p} fits a phone: nothing clipped, no sideways scroll, no console errors`, status === 200 && x === 0 && over.length === 0 && errors.length === 0, `status ${status}, scrollX ${x} ${over.join("; ")} ${errors.join(" | ")}`);
    await page.close();
  }

  await browser.close();
  return results;
}
