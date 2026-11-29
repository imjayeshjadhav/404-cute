import type { Metadata, Viewport } from "next";
import { Young_Serif, Atkinson_Hyperlegible, Gochi_Hand } from "next/font/google";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import "./globals.css";

const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
});

const gochi = Gochi_Hand({
  variable: "--font-gochi",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description =
  "A tiny post office run by moles. If a link ever leads you somewhere empty, Marlo at the dead letter desk will help you find your way home.";
const preview = "/api/postcard?path=/letters/to-the-old-greenhouse&to=parcels";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Underburrow Post Office",
    template: "%s · Underburrow Post Office",
  },
  description,
  openGraph: {
    title: "Underburrow Post Office",
    description,
    type: "website",
    images: [{ url: preview, width: 1200, height: 750, alt: "A postcard from Marlo the mole at the dead letter desk" }],
  },
  twitter: { card: "summary_large_image", title: "Underburrow Post Office", description, images: [preview] },
};

export const viewport: Viewport = {
  themeColor: "#fbe7a1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${youngSerif.variable} ${atkinson.variable} ${gochi.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
