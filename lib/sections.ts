/**
 * Every real page on the site. The 404 sorter, the pigeonhole wall,
 * the site navigation and the footer all read from this one list, so a
 * drawer can never point at a page that does not exist.
 */
export type SectionId = "counter" | "parcels" | "stamps" | "rates" | "staff" | "credits";

export interface Section {
  id: SectionId;
  href: string;
  /** Label written on the pigeonhole card. */
  label: string;
  /** Who looks after this drawer (used in Marlo's lines). */
  keeper: string;
  /** One-line description shown on the landing page and in search results. */
  blurb: string;
  /** Words that suggest a lost letter belongs here. */
  keywords: string[];
}

export const SECTIONS: Section[] = [
  {
    id: "counter",
    href: "/",
    label: "Front counter",
    keeper: "the front desk",
    blurb: "Where every visit starts. Opening hours, notices and the bell.",
    keywords: ["home", "index", "main", "start", "counter", "front", "welcome", "default", "landing", "hello"],
  },
  {
    id: "parcels",
    href: "/parcels",
    label: "Seeds & Parcels",
    keeper: "Hazel the hedgehog",
    blurb: "Seed packets, small parcels and anything that might sprout in transit.",
    keywords: [
      "seed", "seeds", "parcel", "parcels", "packet", "garden", "greenhouse", "plant", "plants",
      "flower", "flowers", "shop", "store", "order", "orders", "package", "box", "delivery",
      "track", "tracking", "shipping", "product", "products", "buy", "cart", "bulb", "grow",
    ],
  },
  {
    id: "stamps",
    href: "/stamps",
    label: "Stamp Album",
    keeper: "Pim the shrew",
    blurb: "Every stamp you have earned at the office, pressed under glass.",
    keywords: [
      "stamp", "stamps", "album", "collection", "gallery", "sticker", "stickers", "art",
      "pictures", "photos", "images", "badge", "badges", "portfolio", "work", "projects",
    ],
  },
  {
    id: "rates",
    href: "/rates",
    label: "Postal Rates",
    keeper: "Old Bramble the toad",
    blurb: "What it costs to send things underground, priced in acorns.",
    keywords: [
      "rates", "rate", "price", "prices", "pricing", "cost", "costs", "fee", "fees", "money",
      "plan", "plans", "pay", "payment", "tariff", "weight", "billing", "subscribe", "acorn",
    ],
  },
  {
    id: "staff",
    href: "/staff",
    label: "Meet the Staff",
    keeper: "Marlo",
    blurb: "The moles, shrews and one toad who keep the post moving.",
    keywords: [
      "staff", "team", "about", "people", "mole", "marlo", "contact", "who", "careers",
      "jobs", "job", "hire", "hiring", "us", "story", "history", "company", "crew",
    ],
  },
  {
    id: "credits",
    href: "/credits",
    label: "Credits",
    keeper: "the archive",
    blurb: "How this office was built, who helped, and the licences.",
    keywords: [
      "credits", "credit", "colophon", "license", "licence", "ai", "made", "source", "github",
      "readme", "thanks", "disclosure", "legal", "privacy", "terms", "docs", "help", "faq",
    ],
  },
];

export const SECTION_BY_ID: Record<SectionId, Section> = Object.fromEntries(
  SECTIONS.map((s) => [s.id, s]),
) as Record<SectionId, Section>;

/** The broken link we hand to judges and put on the landing page. */
export const DEMO_LOST_PATH = "/letters/to-the-old-greenhouse";
