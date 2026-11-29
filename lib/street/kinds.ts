/**
 * Reading an address. Every kind below is decided by a visible pattern in the
 * path itself (an extension, digits, a date, a well-known probe path), never
 * guessed. These kinds only change how the gali is drawn and described.
 *
 * Nothing here accuses anyone: a path that many strangers try (like
 * /wp-admin) is shown as a locked door and described kindly.
 */
export type SegmentKind = "word" | "numeric" | "dated" | "uuid" | "file" | "probe" | "unicode";

/** The kind of the whole address, in priority order (first match wins). */
export type AddressKind =
  | "probe"
  | "case"
  | "nested"
  | "typo"
  | "file"
  | "dated"
  | "uuid"
  | "numeric"
  | "deep"
  | "unicode"
  | "plain";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LONG_HEX = /^[0-9a-f]{24,}$/;
const EXTENSION = /\.([a-z][a-z0-9]{0,4})$/;
const ISO_DATE = /^(?:19|20)\d{2}-\d{2}(?:-\d{2})?$/;
const YEAR = /^(?:19|20)\d{2}$/;
const MONTH = /^(?:0?[1-9]|1[0-2])$/;

/** Paths that many strangers try on every site. Shown as a locked door. */
const PROBE_EXACT = new Set([
  "..", ".", "admin", "administrator", "phpmyadmin", "pma", "cgi-bin", "config", "backup", "backups", "shell",
  "xmlrpc.php", "wp-login.php", "wp-config.php", "setup.php", "install.php", "config.php", "passwd", "etc",
  "vendor", "db.sql", "dump.sql", "backup.zip", "id_rsa", "web.config",
]);
const PROBE_PATTERN = /^(?:wp-|\.env|\.git|\.svn|\.ht|\.aws|\.ds_store|phpmyadmin|adminer|actuator|server-status)/;

export function splitPath(address: string): string[] {
  return address
    .split(/[?#]/)[0]
    .split("/")
    .filter((s) => s.length > 0);
}

export function extensionOf(segment: string): string | null {
  const m = segment.toLowerCase().match(EXTENSION);
  return m ? m[1] : null;
}

export function classifySegments(segments: string[]): SegmentKind[] {
  const kinds: SegmentKind[] = segments.map((seg, i) => {
    const s = seg.toLowerCase();
    if (PROBE_EXACT.has(s) || PROBE_PATTERN.test(s)) return "probe";
    if (/[^\u0000-\u007f]/.test(seg)) return "unicode";
    if (UUID.test(s) || LONG_HEX.test(s)) return "uuid";
    if (ISO_DATE.test(s)) return "dated";
    if (/^\d{2,}$/.test(s)) return "numeric";
    if (i === segments.length - 1 && extensionOf(s)) return "file";
    return "word";
  });
  // /2019/05/... : a year followed by a month is a dated path, not two numbers.
  for (let i = 0; i + 1 < segments.length; i++) {
    if (YEAR.test(segments[i]) && MONTH.test(segments[i + 1])) {
      kinds[i] = "dated";
      kinds[i + 1] = "dated";
    }
  }
  return kinds;
}

/** Pattern-only address kinds (route-aware kinds like "nested" and "typo" are added by the street planner). */
export function patternKinds(segments: string[], kinds: SegmentKind[]): AddressKind[] {
  const out: AddressKind[] = [];
  if (kinds.includes("probe")) out.push("probe");
  if (kinds[kinds.length - 1] === "file") out.push("file");
  if (kinds.includes("dated")) out.push("dated");
  if (kinds.includes("uuid")) out.push("uuid");
  if (kinds.includes("numeric")) out.push("numeric");
  if (segments.length >= 4) out.push("deep");
  if (kinds.includes("unicode")) out.push("unicode");
  return out;
}

const ORDER: AddressKind[] = ["probe", "case", "nested", "typo", "file", "dated", "uuid", "numeric", "deep", "unicode", "plain"];

export function primaryKind(all: AddressKind[]): AddressKind {
  for (const k of ORDER) if (all.includes(k)) return k;
  return "plain";
}
