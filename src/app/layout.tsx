import type { Metadata } from "next";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-600.css";
import "./globals.css";
import { LuminaProvider } from "@/lib/data/store";
import { CosmicBackdrop } from "@/components/atmosphere/CosmicBackdrop";
import { MotionProvider } from "@/components/motion/MotionPrimitives";
import { SpotlightCursorTracker } from "@/components/motion/SpotlightCursorTracker";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { InitialLoader } from "@/components/layout/InitialLoader";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Analytics } from "@vercel/analytics/next";
import { OFFICIAL_EMAIL, SOCIAL_LINKS } from "@/lib/competition/constants";
import { getSiteUrl } from "@/lib/env";

const SITE_URL = getSiteUrl();
const SITE_TITLE =
  "Lumina '26 - Premiere Astrophotography Competition by SEDS Juniors Sri Lanka";
const SITE_DESCRIPTION =
  "Lumina '26 is the premiere nationwide virtual astrophotography competition by SEDS Juniors Sri Lanka, featuring Young & Open tracks and the Astrophotographer of the Year Sri Lanka 2026 awards.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | Lumina '26 - SEDS Juniors Sri Lanka",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Lumina '26",
  keywords: [
    "Lumina 26",
    "Lumina '26",
    "astrophotography competition Sri Lanka",
    "Astrophotographer of the Year Sri Lanka 2026",
    "SEDS Juniors Sri Lanka",
    "SEDS Sri Lanka",
    "deep sky imaging",
    "nightscapes Sri Lanka",
    "astronomy competition Sri Lanka",
  ],
  authors: [{ name: "SEDS Juniors Sri Lanka" }],
  creator: "navida.design",
  publisher: "SEDS Juniors Sri Lanka",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_LK",
    url: "/",
    siteName: "Lumina '26 — SEDS Juniors Sri Lanka",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    site: "@SEDSJuniorsSL",
    creator: "@SEDSJuniorsSL",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: "Lumina '26 — Astrophotography Competition",
  description: SITE_DESCRIPTION,
  startDate: "2026-12-01",
  endDate: "2027-01-21",
  eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
  eventStatus: "https://schema.org/EventScheduled",
  location: {
    "@type": "VirtualLocation",
    url: SITE_URL,
  },
  organizer: {
    "@type": "Organization",
    name: "SEDS Juniors Sri Lanka",
    email: OFFICIAL_EMAIL,
    url: SITE_URL,
    sameAs: SOCIAL_LINKS.map((s) => s.href),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c"),
          }}
        />
        <LuminaProvider>
          <MotionProvider>
            <InitialLoader />
            <CustomCursor />
            <SpotlightCursorTracker />
            <CosmicBackdrop />
            <Navbar />
            <main className="min-h-[70vh]">{children}</main>
            <Footer />
          </MotionProvider>
        </LuminaProvider>
        <Analytics />
      </body>
    </html>
  );
}
