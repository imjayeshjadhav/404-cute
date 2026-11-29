import { PACKETS } from "./data/parcels";
import { RATES } from "./data/rates";
import { STAFF } from "./data/staff";

/**
 * Every real page on the site, and what is really on it.
 *
 * This is the single source of truth. The pages render their title, heading
 * and first paragraph from here, and the gali (the 404 page) quotes the same
 * fields when a visitor knocks on a door, so what a house says is what the
 * page it stands for actually says. An end-to-end test fetches every page and
 * checks that the two agree.
 */
export type SectionId = "counter" | "parcels" | "stamps" | "rates" | "staff" | "credits";

export interface Section {
  id: SectionId;
  href: string;
  /** Label for navigation and the name on the door. */
  label: string;
  /** Short label for narrow navigation. */
  short: string;
  /** Who looks after this house. */
  keeper: string;
  /** One line, used in lists and search results. */
  blurb: string;
  /** What a visitor might have been doing when they wanted this page. Reads after "You were ...". */
  intent: string;
  /** Words that suggest a lost letter belongs here. */
  keywords: string[];
  /** The page's tab title, exactly as in its metadata (the home page uses the site title). */
  title: string;
  /** The page's meta description. */
  description: string;
  /** The page's h1. */
  heading: string;
  /** The page's first paragraph. */
  intro: string;
  /** True things a visitor can do on the page. */
  does: string[];
  /** Strings that really appear on the page, used to say why a word matches. */
  texts: string[];
}

export const SITE_NAME = "Chhota Dak Ghar";
export const SITE_GLOSS = "the little post office";
export const SITE_TAGLINE = "The Pocket Post Office, Gali No. 404";
export const SITE_TITLE = SITE_NAME;

export const SECTIONS: Section[] = [
  {
    id: "counter",
    href: "/",
    label: "Front counter",
    short: "Home",
    keeper: "Jayesh, at the front counter",
    blurb: "Where every gali starts. Write any address and walk down it.",
    intent: "starting again from the beginning",
    keywords: ["home", "index", "main", "start", "counter", "front", "welcome", "default", "landing", "hello", "shop", "corner", "namaste"],
    title: SITE_TITLE,
    description:
      "Chhota Dak Ghar, the pocket post office on Gali No. 404. Any address that doesn't exist becomes a gali (a lane) you can walk down to find your way home.",
    heading: "Write an address. Walk down the gali.",
    intro:
      "Chhota Dak Ghar, the little post office, forwards mail for pages that have moved house. Write any address below and see the gali, the lane, it would have lived on.",
    does: ["Write any address and see the gali it would live on", "Ask at the counter where something went"],
    texts: ["Front counter", "Write an address", "Ask at the counter"],
  },
  {
    id: "parcels",
    href: "/parcels",
    label: "Seeds & Parcels",
    short: "Parcels",
    keeper: "Ashwini the hedgehog",
    blurb: "Seed packets, a planter, and anything that might sprout in transit.",
    intent: "looking for something to buy or find",
    keywords: [
      "seed", "seeds", "parcel", "parcels", "packet", "garden", "greenhouse", "plant", "plants",
      "flower", "flowers", "shop", "store", "order", "orders", "package", "box", "delivery",
      "track", "tracking", "shipping", "product", "products", "buy", "cart", "bulb", "grow",
      "marigold", "tulsi", "mogra", "chilli", "tomato", "genda",
    ],
    title: "Seeds & Parcels",
    description: "Six seed packets and a planter, kept by Ashwini the hedgehog. Pick a packet, plant it, and watch it grow.",
    heading: "Seeds & Parcels",
    intro:
      "Anything that might sprout in transit comes here. Ashwini checks every packet for leaks and keeps the shelf at exactly burrow temperature. Pick one and plant it.",
    does: ["Browse six seed packets and their prices in annas", "Plant a packet in the planter and watch it grow"],
    texts: PACKETS.flatMap((p) => [p.name, p.note]),
  },
  {
    id: "stamps",
    href: "/stamps",
    label: "Your Mohalla",
    short: "Mohalla",
    keeper: "Tanuja the shrew",
    blurb: "Every address you have lost, kept as a house in your own mohalla (neighbourhood).",
    intent: "looking for the addresses you lost",
    keywords: [
      "stamp", "stamps", "album", "collection", "gallery", "sticker", "stickers", "art", "town", "register",
      "pictures", "photos", "images", "badge", "badges", "portfolio", "work", "projects", "history", "mohalla",
      "neighbourhood", "neighborhood",
    ],
    title: "Your Mohalla",
    description: "Every address you have lost becomes a house in your own mohalla (neighbourhood). It lives only in this browser.",
    heading: "Your mohalla of lost addresses",
    intro:
      "Each time you lose an address, its house stays here, in your own mohalla (neighbourhood). Tanuja keeps the register, in pencil. Nothing leaves this browser unless you ask for a postcard.",
    does: ["See every address you have lost as a house", "Make a postcard of your mohalla"],
    texts: ["Your mohalla of lost addresses", "Tanuja keeps the register", "Get a postcard of your mohalla"],
  },
  {
    id: "rates",
    href: "/rates",
    label: "Postal Rates",
    short: "Rates",
    keeper: "Veena the toad",
    blurb: "A brass balance and a price board, priced in annas.",
    intent: "wondering what things cost",
    keywords: [
      "rates", "rate", "price", "prices", "pricing", "cost", "costs", "fee", "fees", "money", "rupee", "rupees",
      "plan", "plans", "pay", "payment", "tariff", "weight", "billing", "subscribe", "anna", "annas", "scale", "tola",
    ],
    title: "Postal Rates",
    description: "Weigh things on Veena's brass balance and get a price in annas.",
    heading: "Postal Rates",
    intro:
      "Veena revises these every Diwali. Put something on the balance and the price board does the sums, in annas (sixteen to a rupee). Forwarding mail for a page that moved is always free.",
    does: ["Weigh letters and parcels on the balance", "Get a price in annas for what you're sending"],
    texts: RATES.flatMap((r) => [r.name, r.note]),
  },
  {
    id: "staff",
    href: "/staff",
    label: "Meet the Staff",
    short: "Staff",
    keeper: "all four of us",
    blurb: "Four staff on rotating shifts, and who is on duty right now.",
    intent: "wanting to know who is behind this",
    keywords: [
      "staff", "team", "about", "people", "mole", "jayesh", "tanuja", "ashwini", "veena", "contact", "who", "careers",
      "shift", "rota", "jobs", "job", "hire", "hiring", "us", "story", "company", "crew", "dakiya",
    ],
    title: "Meet the Staff",
    description: "Four staff, one post office. See who is on shift right now, by your own clock.",
    heading: "Meet the Staff",
    intro:
      "Four of us keep the post moving, in shifts around the clock. The rota below shows who is on duty at your local time.",
    does: ["See who is on shift right now", "Read what each of us does"],
    texts: STAFF.flatMap((s) => [s.name, s.role, s.bio]),
  },
  {
    id: "credits",
    href: "/credits",
    label: "Credits",
    short: "Credits",
    keeper: "the archive",
    blurb: "The receipt for how this post office was built, and the AI disclosure.",
    intent: "curious how this was made",
    keywords: [
      "credits", "credit", "colophon", "license", "licence", "ai", "made", "source", "github",
      "readme", "thanks", "disclosure", "legal", "privacy", "terms", "docs", "help", "faq", "receipt",
    ],
    title: "Credits",
    description: "The receipt for how Chhota Dak Ghar was built: fonts, libraries and the AI disclosure.",
    heading: "Credits",
    intro: "Here is the receipt for how this post office was built. Nothing was charged.",
    does: ["Read which fonts and libraries were used, with their licences", "Read the AI disclosure"],
    texts: ["Credits", "AI disclosure", "Fonts and libraries"],
  },
];

export const SECTION_BY_ID: Record<SectionId, Section> = Object.fromEntries(
  SECTIONS.map((s) => [s.id, s]),
) as Record<SectionId, Section>;

export function isSectionId(value: unknown): value is SectionId {
  return typeof value === "string" && Object.hasOwn(SECTION_BY_ID, value);
}

/** The broken link we hand to judges and put on the landing page. */
export const DEMO_LOST_PATH = "/letters/to-the-old-greenhouse";

/** First sentence of a paragraph, for the letterbox peek. */
export function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](?=\s|$)/);
  return (m ? m[0] : text).trim();
}

/** Does this real page actually contain this word? Returns the string that does, so we can quote it. */
export function pageMentions(section: Section, word: string): string | null {
  const w = word.toLowerCase();
  if (w.length < 3) return null;
  const hit = [section.heading, section.intro, ...section.texts].find((t) =>
    t
      .toLowerCase()
      .split(/[^a-z]+/)
      .some((token) => token === w),
  );
  return hit ?? null;
}
