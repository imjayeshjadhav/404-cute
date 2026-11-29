import { SECTION_BY_ID, isSectionId, type SectionId } from "./sections";
import { cleanAddress, sortLetter } from "./sorter";

/**
 * Validation for /api/postcard, kept apart from the renderer so it is unit
 * tested. Two rules: never trust the query string, and never pretend a
 * character was drawn when the postcard's fonts cannot draw it.
 */
export const MAX_TOWN_ADDRESSES = 12;
export const POSTCARD_ADDRESS_LIMIT = 80;

/** What our postcard fonts (Latin) can draw. Everything else is shown as its percent-escape. */
const DRAWABLE = /^[A-Za-z0-9/._~\-+ ]$/;

export interface SafeText {
  /** Text that is safe to hand to the image renderer. */
  display: string;
  /** True when some characters were shown as escapes because the fonts cannot draw them. */
  lossy: boolean;
}

/** Turns any address into text the renderer can draw, escaping (not dropping) what it cannot. */
export function safeText(address: string): SafeText {
  let lossy = false;
  let out = "";
  for (const ch of address) {
    if (DRAWABLE.test(ch)) {
      out += ch;
      continue;
    }
    lossy = true;
    try {
      out += encodeURIComponent(ch);
    } catch {
      out += "%EF%BF%BD"; // a lone surrogate: the replacement character
    }
    if (out.length > POSTCARD_ADDRESS_LIMIT * 3) break;
  }
  if (out.length > POSTCARD_ADDRESS_LIMIT) out = `${out.slice(0, POSTCARD_ADDRESS_LIMIT - 3)}...`;
  return { display: out, lossy };
}

export type PostcardRequest =
  | { kind: "letter"; address: string; text: SafeText; to: SectionId }
  | { kind: "mohalla"; addresses: { address: string; text: SafeText }[] }
  | { kind: "error"; status: number; message: string };

/** Parses and validates the query string. Returns an error description instead of throwing. */
export function parsePostcardRequest(params: URLSearchParams): PostcardRequest {
  const towns = params.getAll("t");
  if (towns.length > 0) {
    const addresses = towns
      .slice(0, MAX_TOWN_ADDRESSES)
      .map((t) => cleanAddress(t.slice(0, 200)))
      .filter((a) => a.length > 1)
      .map((a) => ({ address: a.slice(0, POSTCARD_ADDRESS_LIMIT), text: safeText(a) }));
    if (addresses.length === 0) return { kind: "error", status: 400, message: "No readable addresses were given for the mohalla postcard." };
    return { kind: "mohalla", addresses };
  }

  const path = params.get("path");
  if (!path || path.trim().length < 1) {
    return { kind: "error", status: 400, message: "Give the lost address as ?path=/some/address." };
  }
  const address = cleanAddress(path.slice(0, 300)).slice(0, POSTCARD_ADDRESS_LIMIT);
  const toParam = params.get("to");
  let to: SectionId;
  if (toParam !== null) {
    if (!isSectionId(toParam)) {
      return {
        kind: "error",
        status: 400,
        message: `Unknown recipient. Use one of: ${Object.keys(SECTION_BY_ID).join(", ")}.`,
      };
    }
    to = toParam;
  } else {
    to = sortLetter(address).best.id;
  }
  return { kind: "letter", address, text: safeText(address), to };
}
