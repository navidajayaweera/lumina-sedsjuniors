import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overview, Tracks & Timeline",
  description:
    "Explore Lumina '26 competition tracks (Young Under-18 & Open), four Open Categories, Special Awards, and the official 2026–2027 timeline.",
  alternates: { canonical: "/overview" },
};

export default function OverviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
