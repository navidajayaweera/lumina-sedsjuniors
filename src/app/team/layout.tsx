import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact & Organizing Committee",
  description:
    "Get in touch with the Lumina '26 organizing committee and SEDS Juniors Sri Lanka for competition, eligibility, or technical inquiries.",
  alternates: { canonical: "/team" },
};

export default function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
