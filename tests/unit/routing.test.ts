import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Guards for the hackathon's 404 gate. A catch-all route or a rewrite to the
 * home page would make missing URLs answer 200, which disqualifies the entry.
 */
const ROOT = join(import.meta.dirname, "..", "..");

function routeFolders(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(name, ...routeFolders(full));
  }
  return out;
}

describe("routing: missing URLs can only ever be a real 404", () => {
  it("has app/not-found.tsx", () => {
    assert.ok(existsSync(join(ROOT, "app", "not-found.tsx")));
  });

  it("has no catch-all or optional catch-all route folders", () => {
    const bad = routeFolders(join(ROOT, "app")).filter((n) => n.startsWith("[..") || n.startsWith("[[.."));
    assert.deepEqual(bad, []);
  });

  it("has no Vercel or Netlify rewrite that would answer 200 for everything", () => {
    for (const file of ["vercel.json", "netlify.toml", "_redirects", "public/_redirects"]) {
      const path = join(ROOT, file);
      if (!existsSync(path)) continue;
      const text = readFileSync(path, "utf8");
      assert.doesNotMatch(text, /rewrites|\/\*\s+\/index\.html|status\s*=\s*200/i, `${file} rewrites missing pages`);
    }
  });

  it("next.config has no rewrites or redirects", () => {
    const text = readFileSync(join(ROOT, "next.config.ts"), "utf8");
    assert.doesNotMatch(text, /\brewrites\s*\(|\bredirects\s*\(/);
  });

  it("the proxy never rewrites or redirects", () => {
    const text = readFileSync(join(ROOT, "proxy.ts"), "utf8");
    assert.doesNotMatch(text, /NextResponse\.(rewrite|redirect)/);
  });
});
