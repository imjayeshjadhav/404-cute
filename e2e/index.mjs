import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { bench } from "./bench.mjs";
import { features } from "./features.mjs";
import { defects } from "./defects.mjs";
import { a11y } from "./a11y.mjs";
import { perf } from "./perf.mjs";
import { story } from "./story.mjs";

/**
 * npm run test:e2e
 *   Starts the production server (run `npm run build` first), runs every suite, stops it.
 * BASE_URL=https://your-site.vercel.app npm run test:e2e
 *   Runs the same suites against a deployed site instead.
 * SUITE=bench|features|defects|a11y|story|perf npm run test:e2e
 *   Runs one suite only.
 */
const external = process.env.BASE_URL?.replace(/\/$/, "");
const port = process.env.PORT ?? "3457";
const base = external ?? `http://localhost:${port}`;
const only = process.env.SUITE;
let server;

async function ready(url) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url);
      if (res.status) return;
    } catch {
      /* not up yet */
    }
    await wait(500);
  }
  throw new Error(`Server did not start at ${url}`);
}

try {
  if (!external) {
    server = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "start", "-p", port], {
      stdio: "ignore",
      shell: process.platform === "win32",
    });
    await ready(base);
  }
  console.log(`Testing ${base}\n`);
  const suites = { bench, features, defects, a11y, story, perf };
  const all = [];
  for (const [name, run] of Object.entries(suites)) {
    if (only && only !== name) continue;
    all.push(...(await run(base)));
  }
  const failed = all.filter((r) => !r.ok);
  console.log(`\n${all.length - failed.length} of ${all.length} checks passed.`);
  if (failed.length) {
    console.log("\nFailed:");
    for (const f of failed) console.log(`  [${f.suite}] ${f.name}${f.detail ? ` (${f.detail})` : ""}`);
  }
  process.exitCode = failed.length ? 1 : 0;
} finally {
  if (server) {
    if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
    else server.kill();
  }
}
