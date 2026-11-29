import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { launch, open, reporter, sleep } from "./lib.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

async function scan(page) {
  await page.evaluate(axeSource);
  return page.evaluate(async () =>
    axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] } }),
  );
}

/** axe-core on every page and every state of the 404 page, plus a throttled-network load. */
export async function a11y(base) {
  const { check, results } = reporter("a11y");
  const browser = await launch();

  const report = (label, r) =>
    check(
      `axe: ${label}`,
      r.violations.length === 0,
      r.violations.length ? r.violations.map((v) => `${v.id} x${v.nodes.length}`).join(", ") : `${r.passes.length} rules passed`,
    );

  {
    const { page } = await open(browser, base, "/letters/to-the-old-greenhouse");
    report("404 idle", await scan(page));
    await page.click("button[data-lamp-toggle]");
    await sleep(1100);
    report("404 with the lamp note", await scan(page));
    await page.click("button[data-lamp-toggle]");
    await sleep(500);
    await page.click('[data-drawer="parcels"]');
    await sleep(3200);
    report("404 delivered, with the Burrow Map", await scan(page));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/asdfgh");
    report("404 smudged address", await scan(page));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/qqq/zzz", { width: 360, height: 780, mobile: true });
    report("404 on a phone", await scan(page));
    await page.close();
  }
  for (const p of ["/", "/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
    const { page } = await open(browser, base, p);
    report(p, await scan(page));
    await page.close();
  }

  // Slow network: the explanation must arrive in the server HTML, long before the scripts.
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
    check("Slow 3G: the headline and recovery links are in the first HTML", h1.includes("packed up and moved") && links >= 1, `${tHeading}ms`);
    await page.waitForNetworkIdle({ idleTime: 800, timeout: 90000 });
    check("Slow 3G: the page stays under 450 KB", bytes < 450 * 1024, `${(bytes / 1024).toFixed(0)} KB`);
    await page.close();
  }

  await browser.close();
  return results;
}
