import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Official Rules & Judging Criteria",
  description:
    "Read the official Lumina '26 rules, eligibility, technical file specifications, permissible processing, and 100-point judging rubric.",
  alternates: { canonical: "/rules" },
};

export default function RulesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
