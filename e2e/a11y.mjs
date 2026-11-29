import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { houseButton, launch, open, reporter, seedMohalla, sleep } from "./lib.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

async function scan(page) {
  await page.evaluate(axeSource);
  return page.evaluate(async () =>
    axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] } }),
  );
}

const DEMO = "/letters/to-the-old-greenhouse";

/** axe-core on every page and every state of the gali, plus a throttled-network load. */
export async function a11y(base) {
  const { check, results } = reporter("a11y");
  const browser = await launch();

  const report = (label, r) =>
    check(
      `axe: ${label}`,
      r.violations.length === 0,
      r.violations.length
        ? r.violations.map((v) => `${v.id} x${v.nodes.length} [${v.nodes[0].target.join(" ").slice(0, 60)}]`).join("; ")
        : `${r.passes.length} rules passed`,
    );

  {
    const { page } = await open(browser, base, DEMO);
    report("404 on arrival", await scan(page));
    await page.click(houseButton("parcels"));
    await sleep(600);
    report("404 knocked on a house", await scan(page));
    await page.keyboard.press("p");
    await sleep(300);
    report("404 peeking through the letterbox", await scan(page));
    await page.click(houseButton("rates"));
    await sleep(400);
    await page.click("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(400);
    report("404 after a wrong house (the nudge)", await scan(page));
    await page.click(houseButton("parcels"));
    await sleep(400);
    await page.click("xpath/.//button[contains(., 'Hand the letter over')]");
    await sleep(1800);
    report("404 delivered, with the slip", await scan(page));
    await page.close();
  }
  {
    const { page } = await open(browser, base, DEMO, { before: seedMohalla(["/old-1", "/old-2", "/old-3"]) });
    report("404 with ghost houses, lamps lit and the mohalla", await scan(page));
    await page.close();
  }
  for (const [name, path, opts] of [
    ["404 with an unreadable address", "/asdfgh", {}],
    ["404 with a locked-door address", "/wp-admin", {}],
    ["404 with a file address", "/files/brochure.pdf", {}],
    ["404 with Hindi and emoji in the address", "/" + encodeURIComponent("डाक\u{1F400}"), {}],
    ["404 on a phone", "/qqq/zzz", { width: 360, height: 780, mobile: true }],
  ]) {
    const { page } = await open(browser, base, path, opts);
    report(name, await scan(page));
    await page.close();
  }
  for (const p of ["/", "/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
    const { page } = await open(browser, base, p);
    report(p, await scan(page));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/parcels");
    await page.click("xpath/.//button[contains(., 'Plant')]");
    await sleep(300);
    report("/parcels with a plant in the planter", await scan(page));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/rates");
    await page.click("xpath/.//button[@aria-label='Add one Anything with a live gecko inside']");
    await page.click("xpath/.//button[@aria-label='Add one Postcard']");
    await sleep(300);
    report("/rates with a refused item and a price", await scan(page));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/stamps", { before: seedMohalla(["/old-1", "/old-2"]) });
    await page.click(".mohalla-btn");
    await sleep(300);
    report("/stamps with houses in the mohalla", await scan(page));
    await page.close();
  }

  // ---- Reduced motion: no walking animation, the page is still complete
  {
    const { page } = await open(browser, base, DEMO, { reduce: true });
    await page.click(houseButton("parcels"));
    await sleep(300);
    const walking = await page.$eval(".walker", (e) => e.classList.contains("walking"));
    const anim = await page.$eval(".slot-btn", (e) => getComputedStyle(e).animationName);
    check("Reduced motion: the walker does not animate between doors", walking === false);
    check("Reduced motion: no looping animations on the doors", anim === "none" || anim === "");
    await page.close();
  }

  // ---- Slow network: the explanation must arrive in the server HTML, long before the scripts
  {
    const page = await browser.newPage();
    const cdp = await page.createCDPSession();
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 });
    let bytes = 0;
    cdp.on("Network.loadingFinished", (e) => {
      bytes += e.encodedDataLength;
    });
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    const t0 = Date.now();
    await page.goto(base + "/some/missing/page", { waitUntil: "domcontentloaded" });
    const h1 = await page.$eval("h1", (e) => e.textContent);
    const tHeading = Date.now() - t0;
    const links = await page.$$eval("main a.btn", (a) => a.length);
    const houses = await page.$$eval("[data-gali] li.slot", (e) => e.length);
    check("Slow 3G: the headline, recovery links and the drawn gali are in the first HTML", h1.includes("packed up and moved") && links >= 1 && houses >= 8, `${tHeading}ms, ${houses} houses`);
    await page.waitForNetworkIdle({ idleTime: 800, timeout: 90000 });
    check("Slow 3G: the whole 404 page stays under 450 KB", bytes < 450 * 1024, `${(bytes / 1024).toFixed(0)} KB`);
    await page.close();
  }

  await browser.close();
  return results;
}
