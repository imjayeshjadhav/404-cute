import type { Metadata, Viewport } from "next";
import { Young_Serif, Atkinson_Hyperlegible, Gochi_Hand, Kalam } from "next/font/google";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { GuideButton } from "@/components/story/GuideButton";
import { SECTION_BY_ID, SITE_NAME } from "@/lib/sections";
import "./globals.css";

const youngSerif = Young_Serif({ variable: "--font-young-serif", weight: "400", subsets: ["latin"], display: "swap" });

const atkinson = Atkinson_Hyperlegible({ variable: "--font-atkinson", weight: ["400", "700"], subsets: ["latin"], display: "swap" });

const gochi = Gochi_Hand({ variable: "--font-gochi", weight: "400", subsets: ["latin"], display: "swap" });

// A handwritten face that also covers Devanagari, used only for the Hindi signage.
const kalam = Kalam({ variable: "--font-kalam", weight: "400", subsets: ["devanagari", "latin"], display: "swap", preload: false });

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description = SECTION_BY_ID.counter.description;
const preview = "/api/postcard?path=/letters/to-the-old-greenhouse&to=parcels";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description,
  openGraph: {
    title: SITE_NAME,
    description,
    type: "website",
    images: [{ url: preview, width: 1200, height: 750, alt: "A postcard from Jayesh the mole at Chhota Dak Ghar" }],
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description, images: [preview] },
};

export const viewport: Viewport = {
  themeColor: "#fbe7a1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${youngSerif.variable} ${atkinson.variable} ${gochi.variable} ${kalam.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        <GuideButton />
      </body>
    </html>
  );
}
