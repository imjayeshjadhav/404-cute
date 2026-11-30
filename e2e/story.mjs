import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { blockStorage, fakeClock, launch, open, reporter, sleep } from "./lib.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const DEMO = "/letters/to-the-old-greenhouse";
const GREENHOUSE = "/chameli-gali/12/404007";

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
const text = (page, sel) => page.$eval(sel, (e) => e.textContent).catch(() => "");

/**
 * The story game: "The letter for the Old Greenhouse". The letter comes back
 * (moved, no forwarding address); three staff each hold one line of the new
 * address (a riddle, a seed, a weighing puzzle); the visitor writes it on the
 * envelope, and a brand-new gali is built from it where the letter is finally
 * delivered. Plus the guide in the corner, which follows the shift.
 */
export async function story(base) {
  const { check, results } = reporter("story");
  const browser = await launch();
  try {
    // ---- Who guides you depends on the shift (the page owner if on duty).
    for (const [hour, path, want] of [
      [8, "/rates", "tanuja"],
      [15, "/rates", "veena"],
      [2, "/rates", "jayesh"],
      [12, "/parcels", "ashwini"],
      [8, "/", "tanuja"],
      [23, DEMO, "jayesh"],
    ]) {
      const { page, ctx, errors } = await visitor(browser, base, path, { hour });
      check(`${String(hour).padStart(2, "0")}:10 on ${path}: ${want} is the guide`, (await lead(page)) === want, String(await lead(page)));
      if (errors.length) check(`${path} at ${hour}: no console errors`, false, errors.join(" | "));
      await ctx.close();
    }

    // ---- One voice on a 404: the gali's speaker is whoever is on shift, and the corner guide is the same person.
    for (const [hour, who, name] of [
      [9, "tanuja", "Tanuja"],
      [15, "veena", "Veena"],
      [23, "jayesh", "Jayesh"],
    ]) {
      const { page, ctx } = await visitor(browser, base, "/qqq/zzz", { hour });
      const said = await text(page, '[data-gali] [role="status"]');
      const corner = await lead(page);
      check(`${hour}:10 on a 404: one voice (${name} speaks in the gali and is the corner guide)`, said.includes(`I'm ${name}`) && corner === who && !(await page.$("[data-guide-bubble]")), `${said.slice(0, 50)} | corner=${corner}`);
      await ctx.close();
    }

    // ---- The guide panel by keyboard: three questions, Escape back to the button.
    {
      const { page, ctx } = await visitor(browser, base, "/rates", { hour: 9 });
      await page.focus("[data-guide-button]");
      await page.keyboard.press("Enter");
      await sleep(900);
      const st = await page.evaluate(() => ({
        open: !document.querySelector("[data-guide-panel]")?.hidden,
        focus: document.activeElement?.id,
        text: document.querySelector("[data-guide-panel]")?.textContent ?? "",
        sections: document.querySelectorAll("[data-guide-panel] .guide-body > section").length,
      }));
      check("Guide opens from the keyboard and focus moves into it", st.open && st.focus === "guide-title", JSON.stringify({ ...st, text: undefined }));
      check("Guide is three questions: where am I, what can I do, what next", st.sections === 3 && /Where am I\?/.test(st.text) && /What can I do here\?/.test(st.text) && /What next\?/.test(st.text), String(st.sections));
      const violations = await axe(page);
      check("axe: guide panel open", violations.length === 0, violations.join("; "));
      await page.keyboard.press("Escape");
      await sleep(300);
      const after = await page.evaluate(() => ({ hidden: document.querySelector("[data-guide-panel]").hidden, focus: document.activeElement?.hasAttribute("data-guide-button") }));
      check("Escape closes the guide and focus returns to its button", after.hidden && after.focus, JSON.stringify(after));
      check("At 09:10 Veena is asleep: her puzzle is a note on her desk", /Veena is asleep\. Note on the desk/.test(await text(page, "[data-pin-puzzle]")));
      await ctx.close();
    }

    // ---- "Show me" takes you to the control.
    {
      const { page, ctx } = await visitor(browser, base, "/staff", { hour: 15 });
      await page.click("[data-guide-button]");
      await sleep(900);
      await page.evaluate(() => [...document.querySelectorAll("[data-guide-panel] button")].find((x) => x.textContent.trim() === "Show me")?.click());
      await sleep(900);
      const focus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
      check("“Show me” closes the guide and focuses the control it describes", focus === "rota-title", String(focus));
      await ctx.close();
    }

    // ---- First visit: a one-line welcome at the counter, once.
    {
      const { page, ctx } = await visitor(browser, base, "/", { hour: 21 });
      await sleep(400);
      const kind = await page.$eval("[data-guide-bubble]", (e) => e.getAttribute("data-guide-bubble")).catch(() => null);
      const lines = await page.$$eval("[data-guide-bubble] .guide-line", (els) => els.length).catch(() => 0);
      check("First visit to the counter: one welcome line from whoever is on shift", kind === "welcome" && lines === 1, `${kind} ${lines}`);
      await page.evaluate(() => [...document.querySelectorAll("[data-guide-bubble] button")].find((b) => b.textContent.includes("Not now"))?.click());
      await sleep(300);
      await page.reload({ waitUntil: "load" });
      await sleep(1600);
      check("“Not now” is remembered: no welcome again", !(await page.$("[data-guide-bubble='welcome']")));
      await ctx.close();
    }

    // ---- Laptop 404: the guide never covers the dock or the way home. Phone 404: help lives in the dock.
    {
      const { page, ctx } = await visitor(browser, base, DEMO, { hour: 21, width: 1280, height: 800 });
      const fab = await rect(page, "[data-guide-button]");
      check("Laptop 404: the guide button doesn't cover the dock or Home", fab && !overlaps(fab, await rect(page, "[data-dock]")) && !overlaps(fab, await rect(page, 'main a[href="/"]')));
      await ctx.close();
      const m = await visitor(browser, base, DEMO, { hour: 21, width: 360, height: 740, mobile: true });
      check("Phone 404: no floating button over the gali", !(await visible(m.page, "[data-guide-button]")));
      await m.page.click("[data-dock-guide]");
      await sleep(900);
      check("Phone 404: “Ask for help” in the dock opens the guide", !(await m.page.$eval("[data-guide-panel]", (e) => e.hidden)));
      await m.page.click(".guide-close");
      await sleep(300);
      await m.page.click('[data-gali] li.slot[data-house="parcels"] button');
      await sleep(800);
      const rows = await m.page.evaluate(() => new Set([...document.querySelectorAll("[data-dock] .dock-row button, [data-dock] .dock-row a")].filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return Math.round((b.top + b.bottom) / 2 / 12); })).size);
      check("Phone: after a knock the dock is still one row", rows === 1, `${rows} rows`);
      check("Phone: “Go to” is on the doorstep card right under the street", await visible(m.page, "[data-doorstep] [data-door-go]"));
      await m.ctx.close();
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
        return { gap: Math.round(cr.top - gali.bottom), notchX: Math.round(cr.left + notch), houseX: Math.round(slot.left + slot.width / 2) };
      });
      check(`${w}px: after a knock, the door's card is right under the street, pointing at that door`, r.gap >= 0 && r.gap < 30 && Math.abs(r.notchX - r.houseX) < 16, JSON.stringify(r));
      await ctx.close();
    }

    // ---- The whole adventure, by keyboard, at 15:10 (Ashwini and Veena on shift).
    {
      const { page, ctx, errors } = await visitor(browser, base, "/", { hour: 15 });
      const press = async (sel) => {
        await page.waitForSelector(sel, { timeout: 8000 });
        await page.focus(sel);
        await page.keyboard.press("Enter");
        await sleep(700);
      };
      const go = async (path) => {
        await page.goto(base + path, { waitUntil: "load" });
        await sleep(1500);
      };
      await press("[data-take-letter]");
      await page.waitForSelector("[data-gali]", { timeout: 8000 });
      await sleep(900);
      check("Ch. 0: taking the letter opens its gali (the old address, a real 404)", page.url().endsWith(DEMO));
      await press('[data-gali] li.slot[data-house="parcels"] button');
      await press('[data-dock] button[aria-label="Hand the letter over"]');
      const back = await text(page, "[data-gali-note]");
      check("Ch. 1: the letter comes back: it moved, no forwarding address (and no answer given away)", /moved/.test(back) && /no forwarding address/.test(back) && !/Chameli|No\. 12|404 007/.test(back), back.slice(0, 90));

      await go("/stamps");
      await press('[data-lane="neem"]');
      check("Ch. 2: a wrong lane gets a kind correction, not an error", /Sniff again/.test(await text(page, "[data-lane-reply]")) && !(await page.$("[data-register-entry]")));
      await press('[data-lane="chameli"]');
      check("Ch. 2: Tanuja's riddle solved: the lane is Chameli Gali", /Chameli Gali/.test(await text(page, "[data-register-entry]")));

      await go("/parcels");
      await press('button.packet[aria-label^="Old greenhouse tomato"]');
      await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.startsWith("Plant Old greenhouse tomato"))?.focus());
      await page.keyboard.press("Enter");
      await sleep(7500);
      check("Ch. 3: the sprouted tomato's label gives the house: No. 12", /No\. 12/.test(await text(page, "[data-tomato-label]")) && (await page.$("[data-house-clue='found']")) !== null);

      await go("/rates");
      await press("#read-pin");
      check("Ch. 4: Veena won't read the PIN until the balance shows exactly 7 tolas", /I need exactly 7/.test(await text(page, "[data-pin-puzzle]")));
      for (const item of ["Inland letter", "Inland letter", "Inland letter", "Postcard"]) {
        await page.click(`xpath/.//button[@aria-label='Add one ${item}']`);
        await sleep(150);
      }
      await press("#read-pin");
      check("Ch. 4: seven tolas on the balance: the PIN is 404 007", /404 007/.test(await text(page, "[data-chit]")));

      await go("/#envelope");
      const fill = async (field, value) => {
        await page.focus(`[data-envelope] [data-field="${field}"]`);
        await page.keyboard.type(value);
      };
      await fill("lane", "neem gali");
      await fill("house", "12");
      await fill("pin", "404 007");
      await press("[data-post-letter]");
      const hint = await text(page, "[data-envelope]");
      check("Envelope: a wrong line is pointed out kindly, with your own note", /Check your notes: it's Chameli Gali/.test(hint) && page.url().endsWith("/#envelope"), hint.slice(0, 80));
      await page.$eval('[data-envelope] [data-field="lane"]', (e) => {
        e.focus();
        e.select();
      });
      await page.keyboard.type("Chameli Gali");
      await page.focus("[data-post-letter]");
      await Promise.all([page.waitForNavigation({ waitUntil: "load" }), page.keyboard.press("Enter")]);
      await sleep(1600);
      check("Envelope: the address you wrote becomes a brand-new gali (a real 404)", page.url().endsWith(GREENHOUSE));
      const gh = await page.$eval('[data-gali] li.slot[data-greenhouse="true"]', (e) => e.getAttribute("data-house")).catch(() => null);
      check("Ch. 5: the Old Greenhouse stands lit in the new lane", Boolean(gh));
      check("Ch. 5: you start at the corner and walk to it", (await page.$eval('[data-gali] li.slot[data-selected="true"]', (e) => e.getAttribute("data-house"))) === "counter");
      await press('[data-gali] li.slot[data-house="parcels"] button');
      await press('[data-dock] button[aria-label="Hand the letter over"]');
      check("Ch. 5: a real house won't take it: it points to the greenhouse", /lit greenhouse at the end of Chameli Gali/.test(await text(page, "[data-nudge]")));
      await press(`[data-gali] li.slot[data-house="${gh}"] button`);
      await press('[data-dock] button[aria-label="Hand the letter over"]');
      const finale = await page.$$eval("[data-finale-line]", (els) => els.map((e) => e.getAttribute("data-finale-line")));
      check("Finale: delivered home, all four staff there (awake ones speak, asleep ones left notes)", (await page.$('[data-finale="done"]')) !== null && finale.length === 4 && finale.filter((x) => x === "said").length === 2, finale.join(","));
      await go("/credits");
      const receipt = await page.$eval("[data-shift-receipt]", (e) => ({ state: e.getAttribute("data-shift-receipt"), text: e.textContent }));
      check("Epilogue: the receipt lists every line found and the delivery", receipt.state === "done" && /Chameli Gali/.test(receipt.text) && /No\. 12/.test(receipt.text) && /404 007/.test(receipt.text) && /Delivered the letter/.test(receipt.text), receipt.state);
      check("The whole adventure: no console errors", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }

    // ---- Writing the right address straight away is allowed (nothing is locked).
    {
      const { page, ctx } = await visitor(browser, base, GREENHOUSE, { hour: 3 });
      const gh = await page.$eval('[data-gali] li.slot[data-greenhouse="true"]', (e) => e.getAttribute("data-house"));
      await page.click(`[data-gali] li.slot[data-house="${gh}"] button`);
      await sleep(500);
      await page.click('[data-dock] button[aria-label="Hand the letter over"]');
      await sleep(700);
      const notes = await page.$$eval('[data-finale-line="note"]', (els) => els.length);
      check("At 03:10 only Jayesh is awake for the finale; the other three left notes", notes === 3, String(notes));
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
      check("Secret: three knocks on the empty door drop a note from the former tenant", /moth-eaten note/.test(await text(page, '[data-gali] [role="status"][aria-live="polite"]')));
      await ctx.close();
    }

    // ---- Other 404s carry no story prompt; the way home stays the point.
    {
      const { page, ctx } = await visitor(browser, base, "/old-blog/2019/post-7", { hour: 21 });
      await page.click('[data-gali] li.slot[data-house="counter"] button');
      await sleep(400);
      await page.click('[data-dock] button[aria-label="Hand the letter over"]');
      await sleep(700);
      check("An ordinary 404's delivery has no story invitation", (await page.$('[data-doorstep="delivered"]')) !== null && !(await page.$("[data-gali-note]")));
      check("“More ways home” holds the directory and the search counter", (await page.$("[data-more-ways] form")) !== null);
      await ctx.close();
    }

    // ---- Opening pages directly, with nothing stored, and with storage blocked.
    {
      const { page, ctx, errors } = await visitor(browser, base, "/credits", { hour: 10 });
      check("Direct visit to /credits: the receipt says how to start", (await page.$eval("[data-shift-receipt]", (e) => e.getAttribute("data-shift-receipt"))) === "empty");
      await page.goto(base + "/parcels", { waitUntil: "load" });
      await sleep(1400);
      check("Direct visit to /parcels: Ashwini says what to plant", /Old greenhouse tomato/.test(await text(page, "[data-house-clue]")));
      check("No console errors on direct visits", errors.length === 0, errors.join(" | "));
      await ctx.close();
      const b = await visitor(browser, base, "/stamps", { hour: 9, before: blockStorage });
      await b.page.click('[data-lane="chameli"]');
      await sleep(400);
      check("Blocked storage: the riddle still works within the tab", (await b.page.$("[data-register-entry]")) !== null);
      check("Blocked storage: no errors", b.errors.length === 0, b.errors.join(" | "));
      await b.ctx.close();
    }

    // ---- Just looking around: no story prompts, the guide stays.
    {
      const { page, ctx } = await visitor(browser, base, "/", { hour: 21 });
      await page.click("[data-guide-button]");
      await sleep(900);
      await page.evaluate(() => [...document.querySelectorAll("[data-guide-panel] button")].find((b) => b.textContent.includes("Just looking around"))?.click());
      await sleep(200);
      await page.goto(base + "/stamps", { waitUntil: "load" });
      await sleep(1800);
      check("“Just looking around” turns story prompts off", !(await page.$("[data-guide-bubble]")) && !(await page.$("[data-register]")));
      check("…and the guide button stays", await visible(page, "[data-guide-button]"));
      await ctx.close();
    }

    // ---- Lost in three languages, without JavaScript.
    {
      const { page, ctx } = await visitor(browser, base, "/deep/missing/route", { hour: 21, noJs: true });
      const langs = await page.evaluate(() => ({
        hi: document.querySelector('[data-langs] [lang="hi"] a[href="/"]')?.textContent,
        mr: document.querySelector('[data-langs] [lang="mr"] a[href="/"]')?.textContent,
      }));
      check("404 without JavaScript: the way home in Hindi and Marathi too", langs.hi === "मुख्य पेज पर जाएँ" && langs.mr === "मुख्य पानावर जा", JSON.stringify(langs));
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  return results;
}
