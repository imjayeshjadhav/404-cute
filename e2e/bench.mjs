import { launch, open, reporter, said, sleep } from "./lib.mjs";

/**
 * The judge's bench test: invented URLs return a real 404 with a custom page;
 * the recovery link works from a fresh tab; the delivery works by click,
 * keyboard, drag and touch; nothing logs console errors.
 */
export async function bench(base) {
  const { check, results } = reporter("bench");
  const browser = await launch();

  // Status codes for odd and ordinary addresses.
  for (const [path, want] of [
    ["/", 200], ["/parcels", 200], ["/stamps", 200], ["/rates", 200], ["/staff", 200], ["/credits", 200],
    ["/parcels/", 200], ["/ghost/", 404], ["/deep/lost/page/", 404], ["/ghost?x=1", 404], ["/index.php", 404],
    ["/letters/to-the-old-greenhouse", 404], ["/zzqq", 404], ["/a/b/c/d.html", 404], ["/PARCELS", 404],
    ["/parcels/extra", 404], ["/api/nope", 404], ["/%zz", 404], ["/<script>alert(1)</script>", 404],
  ]) {
    const res = await fetch(base + encodeURI(path).replace("%25zz", "%zz"), { redirect: "manual" });
    check(`HTTP ${want} for ${path}`, res.status === want, String(res.status));
  }
  for (const p of ["/", "/parcels", "/stamps", "/rates", "/staff", "/credits"]) {
    const cacheControl = (await fetch(base + p)).headers.get("cache-control") ?? "";
    check(`${p} is prerendered and cacheable (not served no-store)`, !cacheControl.includes("no-store"), cacheControl);
  }
  const html = await (await fetch(base + "/api/nope")).text();
  check("A mistyped API path shows the address that was asked for", html.includes("/api/nope"));
  const scriptHtml = await (await fetch(base + "/%3Cscript%3Ealert(1)%3C/script%3E")).text();
  check("Markup in an address is escaped, not executed", !scriptHtml.includes("<script>alert(1)</script>"));
  const postcard = await fetch(base + "/api/postcard?path=/x&to=parcels");
  check("Postcard is a PNG", postcard.status === 200 && (postcard.headers.get("content-type") ?? "").includes("image/png"));

  // Desktop: click flow.
  {
    const { page, errors, status } = await open(browser, base, "/letters/to-the-old-greenhouse");
    check("404 status on direct load", status === 404, String(status));
    const again = await page.reload({ waitUntil: "load" });
    check("404 status on reload", again.status() === 404, String(again.status()));
    check("No 'Go back' button in a fresh tab", !(await page.$("xpath/.//button[contains(., 'Go back')]")));
    await sleep(800);
    await page.click('[aria-label^="Lost letter"]');
    await sleep(300);
    check("Picking up the letter", (await said(page)).includes("choose a pigeonhole"));
    await page.click('[data-drawer="stamps"]');
    await sleep(500);
    check("A wrong drawer gets a nudge", (await said(page)).includes("not Stamp Album"));
    await page.click("button[data-lamp-toggle]");
    await sleep(900);
    const note = await page.$eval("#tenant-note", (e) => e.textContent).catch(() => "");
    check("The lamp reveals a note", note.length > 40, note.slice(0, 50));
    await page.click("button[data-lamp-toggle]");
    await sleep(400);
    await page.click('[data-drawer="parcels"]');
    await sleep(2600);
    check("The right drawer delivers", Boolean(await page.$('[aria-label="Forwarding slip"]')));
    const home = await page.$eval('[aria-label="Forwarding slip"] a.btn-ink', (a) => a.getAttribute("href")).catch(() => null);
    check("The slip links to the real page", home === "/parcels", String(home));
    const stamps = await page.evaluate(() => localStorage.getItem("underburrow.stamps"));
    check("Stamps are awarded", Boolean(stamps?.includes("first-delivery") && stamps.includes("lamp-reader")), stamps ?? "");
    await page.type('input[name="q"]', "sunflwer seeds");
    await page.click('xpath/.//button[contains(., "Ask Marlo")]');
    await sleep(900);
    check("Ask Marlo finds the parcels drawer", (await page.$$eval('section a[href="/parcels"]', (a) => a.length)) > 0);
    await page.click('[aria-label="Forwarding slip"] a.btn-ink');
    await page.waitForNavigation({ waitUntil: "load" }).catch(() => {});
    check("The recovery link navigates", page.url().endsWith("/parcels"), page.url());
    check("No console errors (desktop)", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Keyboard only.
  {
    const { page, errors } = await open(browser, base, "/staff/the-mole-who-left");
    let reached = false;
    let ring = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const a = document.activeElement;
        const cs = getComputedStyle(a);
        return { label: a.getAttribute("aria-label") ?? "", ring: cs.outlineStyle !== "none" && cs.outlineWidth !== "0px" };
      });
      if (info.label.startsWith("Lost letter")) {
        reached = true;
        ring = info.ring;
      }
    }
    check("The letter is reachable with Tab", reached);
    check("The letter shows a visible focus ring", ring);
    await page.keyboard.press("Enter");
    await sleep(300);
    check("Enter picks the letter up", (await said(page)).includes("choose a pigeonhole"));
    await page.keyboard.press("Escape");
    await sleep(200);
    check("Escape puts it back down", (await said(page)).includes("Back on the counter"));
    await page.keyboard.press("Enter");
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      if ((await page.evaluate(() => document.activeElement.dataset?.drawer)) === "staff") break;
    }
    await page.keyboard.press("Enter");
    await sleep(2600);
    check("Delivery by keyboard alone", Boolean(await page.$('[aria-label="Forwarding slip"]')), await said(page));
    check("No console errors (keyboard)", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Drag.
  {
    const { page, errors } = await open(browser, base, "/rates/for-a-very-heavy-worm");
    const letter = await page.$('[aria-label^="Lost letter"]');
    await letter.scrollIntoView();
    await sleep(1500);
    const a = await letter.boundingBox();
    const b = await (await page.$('[data-drawer="rates"]')).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(
        a.x + a.width / 2 + ((b.x + b.width / 2 - a.x - a.width / 2) * i) / 20,
        a.y + a.height / 2 + ((b.y + b.height / 2 - a.y - a.height / 2) * i) / 20,
      );
      await sleep(16);
    }
    await page.mouse.up();
    await sleep(2600);
    check("Dragging the letter into a drawer delivers", Boolean(await page.$('[aria-label="Forwarding slip"]')), await said(page));
    check("No console errors (drag)", errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Phone with reduced motion, touch.
  {
    const { page, errors, status } = await open(browser, base, "/zz/nonsense-here", { width: 360, height: 780, mobile: true, reduce: true });
    check("Phone: 404 status", status === 404);
    const x = await page.evaluate(() => {
      window.scrollTo(200, window.scrollY);
      const sx = window.scrollX;
      window.scrollTo(0, window.scrollY);
      return sx;
    });
    check("Phone: no horizontal scroll at 360px", x === 0, `scrollX ${x}`);
    await page.tap('[data-drawer="rates"]');
    await sleep(2200);
    check("Phone: tapping a drawer delivers (reduced motion)", Boolean(await page.$('[aria-label="Forwarding slip"]')), await said(page));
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
    check(`${p} fits a phone and logs no errors`, status === 200 && x === 0 && errors.length === 0, `status ${status}, scrollX ${x} ${errors.join(" | ")}`);
    await page.close();
  }

  await browser.close();
  return results;
}
