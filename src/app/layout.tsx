import type { Metadata } from "next";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { LuminaProvider } from "@/lib/data/store";
import { CosmicBackdrop } from "@/components/atmosphere/CosmicBackdrop";
import { SpotlightCursorTracker } from "@/components/motion/SpotlightCursorTracker";
import { CustomCursor } from "@/components/motion/CustomCursor";
import { Navbar } from "@/components/layout/Navbar";
import { TrackEntriesDrawer } from "@/components/layout/TrackEntriesDrawer";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: {
    default: "Lumina '26 — Astrophotography Competition & Webinar Series",
    template: "%s | Lumina '26 — SEDS Juniors Sri Lanka",
  },
  description:
    "Nationwide virtual astrophotography competition and submission showcase by SEDS Juniors Sri Lanka, culminating in the Astrophotographer of the Year Sri Lanka 2026 awards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <LuminaProvider>
          <CustomCursor />
          <SpotlightCursorTracker />
          <CosmicBackdrop />
          <Navbar />
          <TrackEntriesDrawer />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
        </LuminaProvider>
      </body>
    </html>
  );
}
