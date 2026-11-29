import { launch, open, reporter, seedMohalla, sleep } from "./lib.mjs";

/**
 * Smoothness checks, on a 4x slowed-down CPU (roughly a mid-range phone):
 *   - knocking and walking the gali never blocks the page for long;
 *   - a page left alone does almost no work (no endless repaints);
 *   - how much JavaScript each page downloads.
 * Numbers are printed so before/after changes can be compared.
 */
const IDLE_BUDGET_MS = 250; // main-thread work in 3 s of doing nothing, 4x CPU
// The very first click compiles the gali's code paths (about 110 ms at 4x, ~27 ms on a
// normal laptop); every later step measures 50-90 ms. The first click is counted, not warmed up.
const LONG_TASK_MS = 120;
const JS_BUDGET_KB = 260; // compressed JavaScript per page

async function cpuSlowdown(page, rate = 4) {
  const cdp = await page.createCDPSession();
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await cdp.send("Performance.enable");
  return cdp;
}

async function taskMs(cdp) {
  const { metrics } = await cdp.send("Performance.getMetrics");
  return (metrics.find((m) => m.name === "TaskDuration")?.value ?? 0) * 1000;
}

async function idleWork(page, cdp) {
  // "At rest" means after loading has finished: link prefetches and lazy chunks are one-off
  // work, not lag. Anything still running after the network goes quiet is counted.
  await page.waitForNetworkIdle({ idleTime: 600, timeout: 15000 }).catch(() => {});
  await sleep(800);
  const a = await taskMs(cdp);
  await sleep(3000);
  return Math.round((await taskMs(cdp)) - a);
}

const watchLongTasks = () => {
  window.__long = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__long.push(Math.round(e.duration));
  }).observe({ type: "longtask", buffered: false });
};

async function jsKb(page) {
  return page.evaluate(() =>
    Math.round(
      performance
        .getEntriesByType("resource")
        .filter((r) => r.initiatorType === "script" || r.name.endsWith(".js"))
        .reduce((n, r) => n + (r.transferSize || r.encodedBodySize || 0), 0) / 1024,
    ),
  );
}

export async function perf(base) {
  const { check, results } = reporter("perf");
  const browser = await launch();
  const ghosts = seedMohalla(["/old/letter", "/blog/2019/hello", "/shop/cart.php", "/wp-admin", "/stamps/rare", "/about-us"]);
  const visits3 = `try { localStorage.setItem("chhotadakghar.visits", "3"); } catch {}`;
  try {
    // The gali: walk and knock ten times on a slow CPU.
    {
      const { page } = await open(browser, base, "/letters/to-the-old-greenhouse", { before: `${ghosts};${visits3}` });
      const cdp = await cpuSlowdown(page);
      await page.evaluate(watchLongTasks);
      const idle = await idleWork(page, cdp);
      check(`404 page at rest does little work (${idle} ms of main thread in 3 s)`, idle < IDLE_BUDGET_MS, `budget ${IDLE_BUDGET_MS} ms`);

      const times = [];
      for (let i = 0; i < 10; i++) {
        const label = i % 2 === 0 ? "Walk right" : "Knock";
        const t = await page.evaluate(async (label) => {
          const btn = [...document.querySelectorAll("[data-dock] button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent).includes(label));
          if (!btn || btn.disabled) return -1;
          const t0 = performance.now();
          btn.click();
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          return Math.round(performance.now() - t0);
        }, label);
        if (t >= 0) times.push(t);
        await sleep(250);
      }
      const longs = await page.evaluate(() => window.__long);
      const worst = Math.max(0, ...longs);
      const slowest = Math.max(0, ...times);
      const kb = await jsKb(page);
      check(`walking and knocking: slowest response ${slowest} ms on a 4x slower CPU`, slowest < 200, times.join(","));
      check(`walking and knocking: no long task over ${LONG_TASK_MS} ms (worst ${worst} ms)`, worst <= LONG_TASK_MS, longs.join(",") || "none");
      check(`404 page JavaScript: ${kb} KB`, kb < JS_BUDGET_KB);
      await page.close();
    }

    // Every real page, left alone, should go quiet.
    for (const path of ["/", "/parcels", "/rates", "/staff", "/stamps", "/credits"]) {
      const { page } = await open(browser, base, path, { before: ghosts });
      const cdp = await cpuSlowdown(page);
      const idle = await idleWork(page, cdp);
      const kb = await jsKb(page);
      check(`${path} at rest does little work (${idle} ms in 3 s)`, idle < IDLE_BUDGET_MS, `budget ${IDLE_BUDGET_MS} ms`);
      check(`${path} JavaScript: ${kb} KB`, kb < JS_BUDGET_KB);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
