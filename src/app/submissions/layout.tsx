import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Submissions Dashboard",
  description:
    "Manage your Lumina '26 astrophotography submissions, track Young or Open category quotas, and edit or withdraw entries before the portal closes.",
  robots: { index: false, follow: false },
};

export default function SubmissionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
