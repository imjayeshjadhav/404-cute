import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Find an installed Chromium-based browser, or use BROWSER_PATH. */
export function findBrowser() {
  if (process.env.BROWSER_PATH) return process.env.BROWSER_PATH;
  const candidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
  ];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("No Chrome, Chromium or Edge found. Set BROWSER_PATH to its executable.");
  return found;
}

export const launch = () => puppeteer.launch({ executablePath: findBrowser(), headless: "new", args: ["--no-sandbox"] });

/** Collects PASS/FAIL lines. */
export function reporter(suite) {
  const results = [];
  const check = (name, ok, detail = "") => {
    results.push({ suite, name, ok: Boolean(ok), detail });
    console.log(`${ok ? "PASS" : "FAIL"}  [${suite}] ${name}${detail ? `  (${detail})` : ""}`);
  };
  return { check, results };
}

/**
 * Opens a page. The browser's own "status of 404" log line for the missing
 * document is expected on a 404 page, so it is ignored; everything else that
 * is an error or warning is collected.
 *
 * `before` runs in the page before any of its scripts (to block storage, fake
 * the clock or seed the mohalla). `skipWait` returns straight after load.
 */
export async function open(browser, base, path, { width = 1440, height = 900, mobile = false, reduce = false, referer, before, noJs = false } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.text().includes("status of 404")) return;
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  // The 404 document itself is expected to be a 404; any other file that fails to load is a broken asset.
  // (Prefetches of other missing pages, marked _rsc, are 404 by design.)
  page.on("response", (r) => {
    const type = r.request().resourceType();
    if (r.status() >= 400 && type !== "document" && !r.url().includes("_rsc=") && !r.url().includes("/api/")) errors.push(`${r.status()} ${type} ${r.url()}`);
  });
  await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile });
  if (reduce) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  if (noJs) await page.setJavaScriptEnabled(false);
  if (before) await page.evaluateOnNewDocument(before);
  const res = await page.goto(base + path, { waitUntil: "load", referer });
  await sleep(noJs ? 200 : 1300);
  return { page, errors, res, status: res.status() };
}

/** Everything Jayesh says and announces in the gali (the polite live region). */
export const said = (page) => page.$eval('[data-gali] [role="status"][aria-live="polite"]', (e) => e.textContent);

/** The doorstep panel's state: "arrived", "knocked" or "delivered". */
export const doorstep = (page) => page.$eval("[data-doorstep]", (e) => e.getAttribute("data-doorstep")).catch(() => null);

export const doorstepText = (page) => page.$eval("[data-doorstep]", (e) => e.textContent).catch(() => "");

/** Id of the house the walker is standing at. */
export const selectedHouse = (page) => page.$eval('[data-gali] li.slot[data-selected="true"]', (e) => e.getAttribute("data-house")).catch(() => null);

/** Order of the houses along the gali. */
export const houseOrder = (page) => page.$$eval("[data-gali] li.slot", (els) => els.map((e) => e.getAttribute("data-house")));

export const houseButton = (id) => `[data-gali] li.slot[data-house="${id}"] button`;

export async function clickByText(page, selector, text) {
  const handles = await page.$$(selector);
  for (const h of handles) {
    const t = await h.evaluate((e) => e.textContent.trim());
    if (t.includes(text)) {
      await h.click();
      return true;
    }
  }
  return false;
}

/** A page-side script that makes the browser's clock read a fixed local time (hours, minutes). */
export const fakeClock = (hours, minutes = 0) => `
  (() => {
    const RealDate = Date;
    const base = new RealDate();
    base.setHours(${hours}, ${minutes}, 0, 0);
    const offset = base.getTime() - RealDate.now();
    class FakeDate extends RealDate {
      constructor(...args) { if (args.length === 0) super(RealDate.now() + offset); else super(...args); }
      static now() { return RealDate.now() + offset; }
    }
    window.Date = FakeDate;
  })();
`;

/** Seeds the mohalla with some earlier lost addresses (as if from earlier visits). */
export const seedMohalla = (addresses) => `
  (() => {
    try {
      if (window.__seeded) return;
      window.__seeded = true;
      if (!localStorage.getItem("chhotadakghar.mohalla")) {
        const e = ${JSON.stringify(addresses)}.map((a, i) => ({ a, t: Date.now() - (i + 1) * 86400000 }));
        localStorage.setItem("chhotadakghar.mohalla", JSON.stringify({ v: 1, e }));
      }
    } catch {}
  })();
`;

export const blockStorage = `
  (() => {
    const boom = () => { throw new DOMException("blocked", "SecurityError"); };
    Object.defineProperty(window, "localStorage", { get: boom });
    Object.defineProperty(window, "sessionStorage", { get: boom });
  })();
`;

/**
 * Elements poking out past the right edge of the viewport and not inside a
 * scroll container. Catches content that is clipped (body has overflow-x: clip,
 * so window.scrollX alone can't see it).
 */
export const overflowing = (page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const bad = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.right <= vw + 1) continue;
      let clipped = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") {
          clipped = true;
          break;
        }
      }
      if (!clipped && getComputedStyle(el).position !== "fixed") bad.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} right=${Math.round(r.right)}`);
      if (bad.length >= 3) break;
    }
    return bad;
  });
