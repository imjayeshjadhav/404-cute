import { launch, open, reporter, sleep } from "./lib.mjs";

const PNG = (res) => res.status === 200 && (res.headers.get("content-type") ?? "").includes("image/png");

/**
 * The defects found in the audit, kept fixed: postcards for any script, bad
 * recipients, caching, rate limiting, security headers, no-JavaScript, offline
 * and busy-server behaviour of the counter search.
 */
export async function defects(base) {
  const { check, results } = reporter("defects");
  const get = (path, headers) => fetch(base + path, { headers });

  // ---- Postcards: any script, never "undefined", never a dropped connection
  const cases = [
    ["a normal address", "path=/letters/to-the-old-greenhouse&to=parcels"],
    ["emoji and Arabic", "path=/%F0%9F%90%80%D8%A7%D9%84%D9%85%D9%88%D9%84&to=counter"],
    ["Devanagari", "path=/%E0%A4%A1%E0%A4%BE%E0%A4%95%20%E0%A4%98%E0%A4%B0&to=counter"],
    ["Japanese", "path=/%E6%97%A5%E6%9C%AC%E8%AA%9E"],
    ["a lone surrogate", "path=/%ED%A0%80"],
    ["a 5000-character address", `path=/${"a".repeat(5000)}`],
    ["no recipient given", "path=/seeds/for-sale"],
  ];
  for (const [name, qs] of cases) {
    const res = await get(`/api/postcard?${qs}`, { "X-Forwarded-For": `203.0.113.${10 + cases.findIndex((c) => c[0] === name)}` });
    check(`Postcard for ${name} renders a PNG`, PNG(res), `${res.status} ${res.headers.get("content-type")}`);
  }
  for (const to of ["toString", "constructor", "__proto__", "hasOwnProperty", "nope", ""]) {
    const res = await get(`/api/postcard?path=/x&to=${to}`, { "X-Forwarded-For": "203.0.113.50" });
    const body = await res.json().catch(() => ({}));
    check(`Postcard with recipient "${to}" is a clear 400, not "undefined"`, res.status === 400 && /Unknown recipient/.test(body.error ?? ""), `${res.status} ${JSON.stringify(body).slice(0, 60)}`);
  }
  check("Postcard with no address is a 400", (await get("/api/postcard", { "X-Forwarded-For": "203.0.113.51" })).status === 400);
  const mohalla = await get("/api/postcard?t=/a&t=/%F0%9F%90%80&t=/2019/05/post&t=/wp-admin", { "X-Forwarded-For": "203.0.113.52" });
  check("A mohalla postcard with an emoji address renders", PNG(mohalla), String(mohalla.status));
  const cached = await get("/api/postcard?path=/letters/to-the-old-greenhouse&to=parcels", { "X-Forwarded-For": "203.0.113.53" });
  check("Postcards are cacheable at the CDN", /s-maxage=\d+/.test(cached.headers.get("cache-control") ?? ""), cached.headers.get("cache-control") ?? "");
  const t0 = Date.now();
  const repeat = await get("/api/postcard?path=/letters/to-the-old-greenhouse&to=parcels", { "X-Forwarded-For": "203.0.113.53" });
  check("A repeated postcard is served from memory, not re-rendered", PNG(repeat) && repeat.headers.get("x-postcard-cache") === "hit" && Date.now() - t0 < 400, `${Date.now() - t0}ms ${repeat.headers.get("x-postcard-cache")}`);

  // ---- Rate limiting
  {
    const ip = "198.51.100.77";
    const codes = [];
    for (let i = 0; i < 26; i++) codes.push((await get(`/api/postcard?path=/burst-${i}&to=parcels`, { "X-Forwarded-For": ip })).status);
    check("A burst of postcard requests from one client is rate limited", codes.includes(429), JSON.stringify([...new Set(codes)]));
    const blocked = await get("/api/postcard?path=/burst-x&to=parcels", { "X-Forwarded-For": ip });
    check("A rate-limited response says how long to wait", blocked.status === 429 && Number(blocked.headers.get("retry-after")) >= 1, `${blocked.status} retry-after=${blocked.headers.get("retry-after")}`);
    const other = await get("/api/postcard?path=/someone-else&to=parcels", { "X-Forwarded-For": "198.51.100.78" });
    check("Another client is unaffected", other.status === 200);
    const sortCodes = [];
    for (let i = 0; i < 70; i++) sortCodes.push((await get("/api/sort?q=seeds", { "X-Forwarded-For": "198.51.100.90" })).status);
    check("The sort API is rate limited too", sortCodes.includes(429), JSON.stringify([...new Set(sortCodes)]));
  }

  // ---- The sort API
  check("Sort API: an empty question is a clear 400", (await get("/api/sort?q=", { "X-Forwarded-For": "203.0.113.60" })).status === 400);
  {
    const res = await get("/api/sort?q=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E", { "X-Forwarded-For": "203.0.113.61" });
    check("Sort API: markup comes back as JSON text, never as HTML", (res.headers.get("content-type") ?? "").includes("application/json"));
  }

  // ---- Security headers, on a real page, a 404 page and an API response
  const wanted = ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy", "cross-origin-opener-policy", "strict-transport-security"];
  for (const path of ["/", "/ghost", "/api/sort?q=seeds"]) {
    const res = await get(path, { "X-Forwarded-For": "203.0.113.62" });
    const missing = wanted.filter((h) => !res.headers.get(h));
    check(`Security headers are present on ${path}`, missing.length === 0, missing.join(", "));
  }
  {
    const csp = (await get("/ghost")).headers.get("content-security-policy") ?? "";
    check("The CSP forbids framing, plugins and third-party scripts", /frame-ancestors 'none'/.test(csp) && /object-src 'none'/.test(csp) && /script-src 'self'/.test(csp) && !/https?:\/\//.test(csp));
    check("X-Frame-Options and nosniff are set", (await get("/ghost")).headers.get("x-frame-options") === "DENY" && (await get("/ghost")).headers.get("x-content-type-options") === "nosniff");
  }

  const browser = await launch();

  // ---- JavaScript off: the 404 still explains itself and offers a way home
  {
    const { page, status } = await open(browser, base, "/letters/to-the-old-greenhouse", { noJs: true });
    const text = await page.$eval("body", (e) => e.innerText);
    check("With JavaScript off the 404 is still a 404", status === 404);
    check("With JavaScript off it still explains what happened", /packed up and moved/.test(text) && /no page lives at that address/.test(text));
    const links = await page.$$eval("main a", (a) => a.map((x) => x.getAttribute("href")));
    check("With JavaScript off it still offers links home and to the nearest page", links.includes("/") && links.includes("/parcels"), links.slice(0, 8).join(","));
    const html = await page.$eval("body", (e) => e.textContent);
    check("With JavaScript off the gali is in the page as a text directory (inside “More ways home”)", /The gali, as a directory/.test(html) && /your letter's door/.test(html) && /Seeds & Parcels/.test(html) && (await page.$("details[data-more-ways]")) !== null);
    check("With JavaScript off the gali is already drawn", (await page.$$("[data-gali] li.slot")).length >= 8);
    await page.close();
  }

  // ---- The counter search: empty, offline, busy
  {
    const { page } = await open(browser, base, "/letters/to-the-old-greenhouse");
    await page.$eval("details[data-more-ways]", (d) => (d.open = true));
    await page.type('input[name="q"]', "x");
    await page.click("xpath/.//button[contains(., 'Ask Jayesh')]");
    await sleep(300);
    check("Counter search: a one-letter question is explained, not sent", /Write at least a word/.test(await page.$eval("#main", (e) => e.textContent)));
    await page.click('input[name="q"]', { clickCount: 3 });
    await page.keyboard.press("Backspace");
    await page.type('input[name="q"]', "tomato seeds");
    await page.setOfflineMode(true);
    await page.click("xpath/.//button[contains(., 'Ask Jayesh')]");
    await sleep(1200);
    check("Counter search: offline shows a clear message", /pneumatic tube jammed/.test(await page.$eval("#main", (e) => e.textContent)));
    await page.setOfflineMode(false);
    await page.setRequestInterception(true);
    page.on("request", (req) => (req.url().includes("/api/sort") ? req.respond({ status: 429, contentType: "application/json", body: '{"error":"busy"}' }) : req.continue()));
    await page.click("xpath/.//button[contains(., 'Ask Jayesh')]");
    await sleep(800);
    check("Counter search: a busy server is explained", /counter is busy/.test(await page.$eval("#main", (e) => e.textContent)));
    await page.close();
  }
  {
    const { page } = await open(browser, base, "/letters/to-the-old-greenhouse");
    await page.$eval("details[data-more-ways]", (d) => (d.open = true));
    await page.type('input[name="q"]', "tomato seeds");
    await page.click("xpath/.//button[contains(., 'Ask Jayesh')]");
    await sleep(1000);
    check("Counter search: a real question gets a ranked answer", (await page.$$eval('#main a[href="/parcels"]', (a) => a.length)) > 0);
    await page.close();
  }

  await browser.close();
  return results;
}
