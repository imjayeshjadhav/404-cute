import { SECTIONS, type SectionId } from "./sections";

/**
 * Marlo's sorting rules: read the pencilled address (a URL path), and work
 * out which real drawer the letter most likely belongs in.
 *
 * Pure and dependency-free so it runs identically in the 404 server render,
 * the /api/sort route handler and the tests.
 */

const STOPWORDS = new Set([
  "to", "the", "a", "an", "of", "and", "my", "our", "your", "old", "new", "page", "pages",
  "letter", "letters", "www", "html", "htm", "php", "aspx", "for", "in", "on", "at", "by",
  "is", "it", "v1", "v2", "en", "us-en", "p", "id", "post", "posts",
]);

export interface SortReason {
  /** The word from the address that matched. */
  word: string;
  /** The keyword it matched against. */
  keyword: string;
  /** "exact" | "close" (spelling-tolerant) | "prefix" */
  kind: "exact" | "close" | "prefix";
}

export interface SortResult {
  id: SectionId;
  score: number;
  reason: SortReason | null;
}

export interface SortOutcome {
  /** Cleaned path, safe to display. */
  address: string;
  /** Words Marlo could read from the address. */
  words: string[];
  ranking: SortResult[];
  best: SortResult;
  /** True when Marlo is fairly sure; false means "your guess is as good as mine". */
  confident: boolean;
}

/** Restricted Damerau-Levenshtein distance (optimal string alignment). */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

/** Turn a raw path into something safe and readable for display. */
export function cleanAddress(raw: string): string {
  let path = raw || "/";
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep the raw string if it is not valid URI encoding */
  }
  // Drop control characters and collapse whitespace.
  path = path.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (!path.startsWith("/")) path = `/${path}`;
  // "/ghost/" and "/ghost" are the same letter.
  if (path.length > 1) path = path.replace(/\/+$/, "") || "/";
  if (path.length > 96) path = `${path.slice(0, 93)}...`;
  return path;
}

/** Split an address into lowercase words worth reading. */
export function readWords(address: string): string[] {
  const withoutQuery = address.split(/[?#]/)[0];
  const withoutExt = withoutQuery.replace(/\.[a-z0-9]{1,5}$/i, "");
  const words = withoutExt
    // split camelCase so "/oldGreenhouse" still reads as two words
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
  return Array.from(new Set(words)).slice(0, 12);
}

function matchWord(word: string, keyword: string): { score: number; kind: SortReason["kind"] } | null {
  if (word === keyword) return { score: 1, kind: "exact" };
  if (word.length >= 4 && keyword.length >= 4 && (keyword.startsWith(word) || word.startsWith(keyword))) {
    return { score: 0.8, kind: "prefix" };
  }
  const longest = Math.max(word.length, keyword.length);
  if (longest < 4) return null;
  const similarity = 1 - editDistance(word, keyword) / longest;
  if (similarity >= 0.7) return { score: similarity * 0.9, kind: "close" };
  return null;
}

/** Sort a lost letter. Always returns a best guess, even for gibberish. */
export function sortLetter(rawPath: string): SortOutcome {
  const address = cleanAddress(rawPath);
  const words = readWords(address);

  const ranking: SortResult[] = SECTIONS.map((section) => {
    let total = 0;
    let bestReason: SortReason | null = null;
    let bestReasonScore = 0;
    for (const word of words) {
      let wordBest = 0;
      let wordReason: SortReason | null = null;
      for (const keyword of section.keywords) {
        const m = matchWord(word, keyword);
        if (m && m.score > wordBest) {
          wordBest = m.score;
          wordReason = { word, keyword, kind: m.kind };
        }
      }
      total += wordBest;
      if (wordReason && wordBest > bestReasonScore) {
        bestReasonScore = wordBest;
        bestReason = wordReason;
      }
    }
    return { id: section.id, score: Math.round(total * 100) / 100, reason: bestReason };
  }).sort((a, b) => b.score - a.score);

  const top = ranking[0];
  const confident = top.score >= 0.7 && (ranking[1]?.score ?? 0) < top.score;
  const best = confident ? top : { id: "counter" as SectionId, score: 0, reason: null };

  return { address, words, ranking, best, confident };
}

/** Small stable hash so each lost address gets its own case number and notes. */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * The lost address's PIN code. Real Indian PIN codes are six digits; ours all
 * start with 404 (naturally) and the last three come from the address, so the
 * same address always gets the same code. It is part of the story, not a lookup.
 */
export function pinCode(address: string): string {
  return `404${String(hashString(address.toLowerCase()) % 1000).padStart(3, "0")}`;
}

/** "404217" as "404 217". */
export function formatPin(pin: string): string {
  return `${pin.slice(0, 3)} ${pin.slice(3)}`;
}
