import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { blockStorage, fakeClock, launch, open, reporter, sleep } from "./lib.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const DEMO = "/letters/to-the-old-greenhouse";

async function axe(page) {
  await page.evaluate(axeSource);
  const r = await page.evaluate(async () => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] } }));
  return r.violations.map((v) => `${v.id} x${v.nodes.length} [${v.nodes[0].target.join(" ").slice(0, 60)}]`);
}

/** A fresh visitor: their own storage, their own clock. */
async function visitor(browser, base, path, { hour = 21, ...opts } = {}) {
  const ctx = await browser.createBrowserContext();
  const before = `${fakeClock(hour, 10)};${opts.before ?? ""}`;
  const v = await open(ctx, base, path, { ...opts, before });
  return { ...v, ctx };
}

const visible = (page, sel) => page.$eval(sel, (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length)).catch(() => false);
const lead = (page) => page.$eval("[data-guide-button]", (e) => e.getAttribute("data-guide-button")).catch(() => null);
const rect = (page, sel) => page.$eval(sel, (e) => JSON.parse(JSON.stringify(e.getBoundingClientRect()))).catch(() => null);
const overlaps = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * The story game: the guide in the corner is whoever is on shift, it helps on
 * every page, works by keyboard and on a phone, never covers the way home or
 * the gali's controls, and never nags.
 */
export async function story(base) {
  const { check, results } = reporter("story");
  const browser = await launch();
  try {
    // ---- Who guides you depends on the shift (the page owner if on duty).
    for (const [hour, path, want] of [
      [8, "/rates", "tanuja"],
      [15, "/rates", "veena"],
      [21, "/rates", "veena"],
      [2, "/rates", "jayesh"],
      [21, "/parcels", "jayesh"],
      [12, "/parcels", "ashwini"],
      [8, "/", "tanuja"],
      [23, DEMO, "jayesh"],
    ]) {
      const { page, ctx, errors } = await visitor(browser, base, path, { hour });
      check(`${String(hour).padStart(2, "0")}:10 on ${path}: ${want} is the guide`, (await lead(page)) === want, String(await lead(page)));
      if (errors.length) check(`${path} at ${hour}: no console errors`, false, errors.join(" | "));
      await ctx.close();
    }

    // ---- The panel by keyboard: open, read, Escape back to the button.
    {
      const { page, ctx } = await visitor(browser, base, "/rates", { hour: 9 });
      await page.focus("[data-guide-button]");
      await page.keyboard.press("Enter");
      await sleep(900);
      const st = await page.evaluate(() => ({
        open: !document.querySelector("[data-guide-panel]")?.hidden,
        focus: document.activeElement?.id,
        expanded: document.querySelector("[data-guide-button]").getAttribute("aria-expanded"),
        text: document.querySelector("[data-guide-panel]")?.textContent ?? "",
      }));
      check("Guide opens from the keyboard and focus moves into it", st.open && st.focus === "guide-title" && st.expanded === "true", JSON.stringify({ ...st, text: undefined }));
      check("Guide says where you are, what you can do and what's next", /Where am I\?/.test(st.text) && /What can I do here\?/.test(st.text) && /What next\?/.test(st.text) && /Find where the Old Greenhouse moved/.test(st.text));
      const veena = await page.$eval('[data-staff="veena"]', (e) => e.getAttribute("data-awake"));
      check("At 09:10 Veena is asleep on the staff list", veena === "false");
      await page.click('[data-staff="veena"]');
      await sleep(200);
      const note = await page.$eval("[data-guide-said]", (e) => ({ kind: e.getAttribute("data-guide-said"), text: e.textContent }));
      check("An asleep person helps with a note on their desk", note.kind === "note" && /Note on Veena/.test(note.text) && /— V\./.test(note.text), note.text);
      const violations = await axe(page);
      check("axe: guide panel open", violations.length === 0, violations.join("; "));
      await page.keyboard.press("Escape");
      await sleep(300);
      const after = await page.evaluate(() => ({ hidden: document.querySelector("[data-guide-panel]").hidden, focus: document.activeElement?.hasAttribute("data-guide-button") }));
      check("Escape closes the guide and focus returns to its button", after.hidden && after.focus, JSON.stringify(after));
      await ctx.close();
    }

    // ---- "Show me" takes you to the control.
    {
      const { page, ctx } = await visitor(browser, base, "/staff", { hour: 15 });
      await page.click("[data-guide-button]");
      await sleep(900);
      const clicked = await page.evaluate(() => {
        const b = [...document.querySelectorAll("[data-guide-panel] button")].find((x) => x.textContent.trim() === "Show me");
        b?.click();
        return Boolean(b);
      });
      await sleep(900);
      const focus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
      check("“Show me” closes the guide and focuses the control it describes", clicked && focus === "rota-title", String(focus));
      await ctx.close();
    }

    // ---- First visit: welcome at the counter, once. Never a pop-up on the 404 before delivery.
    {
      const { page, ctx } = await visitor(browser, base, "/", { hour: 21 });
      await sleep(400);
      const kind = await page.$eval("[data-guide-bubble]", (e) => e.getAttribute("data-guide-bubble")).catch(() => null);
      const text = await page.$eval("[data-guide-bubble]", (e) => e.textContent).catch(() => "");
      check("First visit to the counter: the people on shift say hello and give the mission", kind === "welcome" && /Jayesh:/.test(text) && /Veena:/.test(text) && /Old Greenhouse/.test(text), text.slice(0, 120));
      await page.evaluate(() => [...document.querySelectorAll("[data-guide-bubble] button")].find((b) => b.textContent.includes("Not now"))?.click());
      await sleep(300);
      await page.reload({ waitUntil: "load" });
      await sleep(1600);
      check("“Not now” is remembered: no welcome again", !(await page.$("[data-guide-bubble='welcome']")));
      await page.goto(base + DEMO, { waitUntil: "load" });
      await sleep(1800);
      check("The 404 never pops a guide bubble before the letter is delivered", !(await page.$("[data-guide-bubble]")));
      await ctx.close();
    }

    // ---- Laptop 404: the guide never covers the dock or the way home.
    {
      const { page, ctx } = await visitor(browser, base, DEMO, { hour: 21, width: 1280, height: 800 });
      const fab = await rect(page, "[data-guide-button]");
      const dock = await rect(page, "[data-dock]");
      const home = await rect(page, 'main a[href="/"]');
      check("Laptop 404: the guide button doesn't cover the dock or Home", fab && !overlaps(fab, dock) && !overlaps(fab, home), JSON.stringify({ fab, dock }));
      await ctx.close();
    }

    // ---- Phone 404: nothing floats over the gali; help is in the dock.
    {
      const { page, ctx } = await visitor(browser, base, DEMO, { hour: 21, width: 360, height: 740, mobile: true });
      check("Phone 404: no floating button over the gali", !(await visible(page, "[data-guide-button]")));
      await page.click("[data-dock-guide]");
      await sleep(900);
      check("Phone 404: “Ask for help” in the dock opens the guide", !(await page.$eval("[data-guide-panel]", (e) => e.hidden)));
      await page.click(".guide-close");
      await sleep(300);
      const focus = await page.evaluate(() => document.activeElement?.hasAttribute("data-dock-guide"));
      check("Phone 404: closing the guide returns focus to the dock", focus);
      await ctx.close();
    }

    // ---- Phone, a real page: the sheet opens and the floating button steps aside.
    {
      const { page, ctx } = await visitor(browser, base, "/parcels", { hour: 12, width: 360, height: 740, mobile: true });
      await page.click("[data-guide-button]");
      await sleep(900);
      const st = await page.evaluate(() => {
        const sheet = document.querySelector(".guide-sheet").getBoundingClientRect();
        return { sheetBottom: Math.round(sheet.bottom), vh: innerHeight, fabHidden: !document.querySelector("[data-guide-button]").offsetParent };
      });
      check("Phone: the guide is a bottom sheet and the button steps aside", st.sheetBottom <= st.vh && st.fabHidden, JSON.stringify(st));
      await ctx.close();
    }

    // ---- Just looking around: no story prompts.
    {
      const { page, ctx } = await visitor(browser, base, "/", { hour: 21 });
      await page.click("[data-guide-button]");
      await sleep(900);
      await page.evaluate(() => [...document.querySelectorAll("[data-guide-panel] button")].find((b) => b.textContent.includes("Just looking around"))?.click());
      await sleep(200);
      await page.goto(base + "/stamps", { waitUntil: "load" });
      await sleep(1800);
      check("“Just looking around” turns story prompts off", !(await page.$("[data-guide-bubble]")));
      check("…and the guide button stays", await visible(page, "[data-guide-button]"));
      await ctx.close();
    }

    // ---- The whole adventure, by keyboard, at 15:10 (Ashwini and Veena on shift).
    {
      const { page, ctx } = await visitor(browser, base, "/", { hour: 15 });
      const press = async (sel) => {
        await page.waitForSelector(sel, { timeout: 8000 });
        await page.focus(sel);
        await page.keyboard.press("Enter");
        await sleep(700);
      };
      const has = (sel) => page.$(sel).then(Boolean);
      await press("[data-take-letter]");
      await page.waitForSelector("[data-gali]", { timeout: 8000 });
      await sleep(900);
      check("Chapter 0: taking the letter opens the gali (a real 404 page)", page.url().endsWith(DEMO));
      await press('[data-gali] li.slot[data-house="parcels"] button');
      await press('[data-dock] button[aria-label="Hand the letter over"]');
      check("Chapter 1: the letter is delivered, and the house gives a note back", (await has('[data-doorstep="delivered"]')) && (await has("[data-gali-note]")));
      await page.goto(base + "/stamps", { waitUntil: "load" });
      await sleep(1500);
      await press("[data-read-entry]");
      check("Chapter 2: Tanuja's register gives the lane", /Gali No\. 404/.test(await page.$eval("[data-register-entry]", (e) => e.textContent).catch(() => "")));
      await page.goto(base + "/parcels", { waitUntil: "load" });
      await sleep(1500);
      await press('button.packet[aria-label^="Old greenhouse tomato"]');
      await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.startsWith("Plant Old greenhouse tomato"))?.focus());
      await page.keyboard.press("Enter");
      await sleep(7500);
      check("Chapter 3: the sprouted tomato's label gives the house", await has("[data-tomato-label]"));
      await page.goto(base + "/rates", { waitUntil: "load" });
      await sleep(1500);
      await press("#pay-postage");
      check("Chapter 4: Veena stamps the letter and the chit has the PIN", /404 007/.test(await page.$eval("[data-chit]", (e) => e.textContent).catch(() => "")));
      await page.goto(base + "/staff", { waitUntil: "load" });
      await sleep(1500);
      const askers = await page.$$eval("[data-ask]", (els) => els.map((e) => e.getAttribute("data-ask")).sort());
      check("Chapter 5: only staff on shift (15:10: Ashwini, Veena) can be asked to carry it", JSON.stringify(askers) === '["ashwini","veena"]', askers.join(","));
      await press('[data-ask="ashwini"]');
      check("…and Ashwini agrees, in her own words", /going to my planter anyway/.test(await page.$eval("[data-carry]", (e) => e.textContent)));
      await page.goto(base + "/parcels", { waitUntil: "load" });
      await sleep(1500);
      check("The finale is ready once all three clues and a carrier are found", (await page.$eval("[data-finale]", (e) => e.getAttribute("data-finale"))) === "ready");
      await press("[data-deliver-greenhouse]");
      const cast = await page.$$eval(".finale-cast strong", (els) => els.map((e) => e.textContent));
      check("Finale: all four staff gather for the handover", ["Jayesh:", "Ashwini:", "Veena:", "Tanuja:"].every((n) => cast.includes(n)), cast.join(" "));
      await page.goto(base + "/credits", { waitUntil: "load" });
      await sleep(1500);
      const receipt = await page.$eval("[data-shift-receipt]", (e) => ({ state: e.getAttribute("data-shift-receipt"), text: e.textContent }));
      check("Epilogue: the shift receipt lists what you did", receipt.state === "done" && /PIN 404 007/.test(receipt.text) && /Ashwini, on shift/.test(receipt.text), receipt.state);
      await page.goto(base + "/", { waitUntil: "load" });
      await sleep(1500);
      check("Home afterwards: the counter thanks the helper", /has its letter/.test(await page.$eval("[data-prologue]", (e) => e.textContent)));
      await ctx.close();
    }

    // ---- Clues in any order; the finale never blocks, it says what's missing, kindly.
    {
      const { page, ctx } = await visitor(browser, base, "/rates", { hour: 21 });
      await page.click("#pay-postage");
      await sleep(400);
      await page.goto(base + "/parcels", { waitUntil: "load" });
      await sleep(1500);
      await page.click("[data-deliver-greenhouse]");
      await sleep(300);
      const missing = await page.$eval("[data-finale-missing]", (e) => e.textContent).catch(() => "");
      check("Out of order is fine: the PIN first, then the finale lists what's missing", /Almost! We still need the lane from Tanuja, the house from Ashwini and someone to carry it/.test(missing), missing.slice(0, 120));
      check("…with a link to each missing place", (await page.$$("[data-finale-missing] a")).length === 3);
      await ctx.close();
    }

    // ---- A secret for the curious: three knocks on your letter's own empty door.
    {
      const { page, ctx } = await visitor(browser, base, DEMO, { hour: 21 });
      const door = await page.$$eval("[data-gali] li.slot", (els) => els.find((e) => e.querySelector(".slot-pin"))?.getAttribute("data-house"));
      for (let i = 0; i < 3; i++) {
        await page.click(`[data-gali] li.slot[data-house="${door}"] button`);
        await sleep(350);
      }
      const said = await page.$eval('[data-gali] [role="status"][aria-live="polite"]', (e) => e.textContent);
      check("Secret: three knocks on the empty door drop a note from the former tenant", /moth-eaten note/.test(said), said.slice(0, 80));
      await page.click("[data-guide-button]");
      await sleep(900);
      check("…and a secret stamp appears on the route card", /A secret/.test(await page.$eval("[data-guide-panel]", (e) => e.textContent)));
      await ctx.close();
    }

    // ---- Opening pages directly, with nothing stored: everything still makes sense.
    {
      const { page, ctx, errors } = await visitor(browser, base, "/credits", { hour: 10 });
      check("Direct visit to /credits: the receipt says how to start", (await page.$eval("[data-shift-receipt]", (e) => e.getAttribute("data-shift-receipt"))) === "empty");
      await page.goto(base + "/parcels", { waitUntil: "load" });
      await sleep(1400);
      check("Direct visit to /parcels: Ashwini says what to plant", /Old greenhouse tomato/.test(await page.$eval("[data-finale]", (e) => e.textContent)));
      check("No console errors on direct visits", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }

    // ---- Blocked storage: the story still works within the tab.
    {
      const { page, ctx, errors } = await visitor(browser, base, "/stamps", { hour: 9, before: blockStorage });
      await page.click("[data-read-entry]");
      await sleep(400);
      check("Blocked storage: Tanuja's entry still opens", await page.$("[data-register-entry]").then(Boolean));
      check("Blocked storage: no errors", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }

    // ---- What a door says appears at the door: right under the street, pointing at it.
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { page, ctx } = await visitor(browser, base, DEMO, { hour: 21, width: w, height: h, mobile: w < 500 });
      await page.click('[data-gali] li.slot[data-house="stamps"] button');
      await sleep(1200);
      const r = await page.evaluate(() => {
        const gali = document.querySelector(".gali").getBoundingClientRect();
        const card = document.querySelector("[data-doorstep-at]");
        const cr = card.getBoundingClientRect();
        const slot = document.querySelector('[data-gali] li.slot[data-house="stamps"]').getBoundingClientRect();
        const notch = parseFloat(getComputedStyle(card, "::before").left);
        return { gap: Math.round(cr.top - gali.bottom), notchX: Math.round(cr.left + notch), houseX: Math.round(slot.left + slot.width / 2), knocked: document.querySelector("[data-doorstep]").getAttribute("data-doorstep") };
      });
      check(`${w}px: after a knock, the door's card is right under the street, pointing at that door`, r.knocked === "knocked" && r.gap >= 0 && r.gap < 30 && Math.abs(r.notchX - r.houseX) < 30, JSON.stringify(r));
      await ctx.close();
    }

    // ---- Lost in three languages.
    {
      const { page, ctx } = await visitor(browser, base, "/deep/missing/route", { hour: 21, noJs: true });
      const langs = await page.evaluate(() => ({
        hi: document.querySelector('[data-langs] [lang="hi"] a[href="/"]')?.textContent,
        mr: document.querySelector('[data-langs] [lang="mr"] a[href="/"]')?.textContent,
      }));
      check("404 without JavaScript: the way home in Hindi and Marathi too", langs.hi === "मुख्य पेज पर जाएँ" && langs.mr === "मुख्य पानावर जा", JSON.stringify(langs));
      await ctx.close();
      const v = await visitor(browser, base, "/rates", { hour: 21 });
      await v.page.click("[data-guide-button]");
      await sleep(900);
      await v.page.click('[data-lang="mr"]');
      await sleep(200);
      const where = await v.page.$eval("#guide-where", (e) => e.textContent);
      check("The guide answers “Where am I?” in Marathi", where === "मी कुठे आहे?", where);
      await v.ctx.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
