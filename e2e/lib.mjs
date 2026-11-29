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

export const launch = () =>
  puppeteer.launch({ executablePath: findBrowser(), headless: "new", args: ["--no-sandbox"] });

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
 */
export async function open(browser, base, path, { width = 1440, height = 900, mobile = false, reduce = false, referer } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.text().includes("status of 404")) return;
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile });
  if (reduce) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const res = await page.goto(base + path, { waitUntil: "load", referer });
  await sleep(1300);
  return { page, errors, res, status: res.status() };
}

/** Marlo's polite live region: everything she says, and the lamp note. */
export const said = (page) => page.$eval('[role="status"][aria-live="polite"]', (e) => e.textContent);
