"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  FileCheck2,
  Layers,
  Shield,
  X as XIcon,
} from "lucide-react";
import {
  JUDGING_RUBRIC,
  PERMISSIBLE_PROCESSING,
  PROHIBITED_PROCESSING,
} from "@/lib/competition/constants";
import {
  FadeIn,
  SmoothAccordion,
} from "@/components/motion/MotionPrimitives";

const KEY_RULES = [
  {
    icon: Shield,
    title: "1 Division Only",
    detail: "Choose Young (≤18) or Open.",
  },
  {
    icon: Layers,
    title: "Entry Limits",
    detail: "5 max Young · 3/category Open.",
  },
  {
    icon: Calendar,
    title: "Capture Window",
    detail: "Jan 1 – Dec 28, 2026 only.",
  },
  {
    icon: FileCheck2,
    title: "RAW Mandatory",
    detail: "Processed JPG/PNG + unedited RAW.",
  },
];

const POLICY_FAQ = [
  {
    id: "copyright",
    question: "Copyright & Attribution",
    answer:
      "You keep 100% copyright of your photographs. Submitting grants SEDS Juniors and SEDS Sri Lanka a non-exclusive, royalty-free right to exhibit and share your work with full credit.",
  },
  {
    id: "voting",
    question: "Public Choice Voting Rules",
    answer:
      "Most Popular Photograph voting runs December 28, 2026 to January 1, 2027. Click-farms or automated bot engagement result in immediate disqualification.",
  },
  {
    id: "conduct",
    question: "Verification & Disqualification",
    answer:
      "Individual entries only. Submitting third-party data, remote commercial observatory files (e.g., iTelescope), AI fill, or altered metadata leads to permanent disqualification. Panel decisions are final.",
  },
];

export default function RulesPage() {
  return (
    <div className="pb-12">
      {/* Page Hero Wash */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-10 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-60"
        />
        <FadeIn className="relative mx-auto max-w-[820px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Rules &amp;{" "}
            <span className="text-[#7E98B8]">100-Pt Rubric</span>
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#9FB5D1] sm:text-base">
            Essential requirements for authentic, verifiable astrophotography
            submissions.
          </p>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[980px] px-4 sm:px-6">
        {/* 4-Cell Top-Beam Hairline Rule Strip */}
        <FadeIn>
          <div className="overflow-hidden rounded-3xl border border-blue-200/15 bg-[#001233]">
            <div className="grid grid-cols-2 divide-y divide-blue-200/10 md:grid-cols-4 md:divide-x md:divide-y-0">
              {KEY_RULES.map((rule) => (
                <div
                  key={rule.title}
                  className="beam-cell group flex flex-col items-center p-6 text-center"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200/15 bg-[#001845] text-blue-300 transition-all duration-300 group-hover:border-blue-200/45 group-hover:bg-[#0466C8]/35 group-hover:text-white group-hover:shadow-[0_0_24px_rgba(4,102,200,0.65)]">
                    <rule.icon className="h-4 w-4" />
                  </div>
                  <h2 className="mt-4 text-sm font-semibold text-white">
                    {rule.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#7E98B8]">{rule.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* 100-Point Rubric Spotlight Card */}
        <FadeIn className="mt-10">
          <div className="card-spotlight-hover rounded-3xl p-7 sm:p-9">
            <div className="flex items-baseline justify-between border-b border-blue-200/15 pb-5">
              <h2 className="text-xl font-semibold text-white">
                100-Point Judging Rubric
              </h2>
              <span className="stat-cobalt-glow font-mono text-2xl font-bold tabular-nums text-white">
                100 pts
              </span>
            </div>

            <div className="divide-y divide-blue-200/10">
              {JUDGING_RUBRIC.map((item) => (
                <div key={item.key} className="py-5 first:pt-6 last:pb-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-white">
                      {item.title}
                    </span>
                    <span className="font-mono tabular-nums text-blue-200">
                      {item.maxPoints} pts
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#001233]/80">
                    <div
                      className="glass-bar-fill h-full rounded-full"
                      style={{ width: `${item.maxPoints}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#9FB5D1]">{item.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* Allowed vs Prohibited */}
        <FadeIn className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="card-spotlight-hover rounded-3xl p-7">
            <div className="flex items-baseline justify-between border-b border-blue-200/10 pb-4">
              <h2 className="text-base font-semibold text-white">
                Permissible Processing
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-wider text-blue-300/90">
                Permissible
              </span>
            </div>
            <ul className="mt-5 space-y-3 text-xs leading-relaxed text-[#9FB5D1]">
              {PERMISSIBLE_PROCESSING.map((rule) => (
                <li key={rule} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-spotlight-hover rounded-3xl p-7">
            <div className="flex items-baseline justify-between border-b border-blue-200/10 pb-4">
              <h2 className="text-base font-semibold text-white">
                Prohibited Manipulation
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#7E98B8]">
                Prohibited
              </span>
            </div>
            <ul className="mt-5 space-y-3 text-xs leading-relaxed text-[#9FB5D1]">
              {PROHIBITED_PROCESSING.map((rule) => (
                <li key={rule} className="flex items-start gap-2.5">
                  <XIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7E98B8]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </FadeIn>

        {/* Policy Accordion */}
        <FadeIn className="mt-10">
          <SmoothAccordion items={POLICY_FAQ} />
        </FadeIn>

        <FadeIn className="mt-12 flex justify-center">
          <Link
            href="/overview"
            className="cta-primary inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold"
          >
            Explore Tracks &amp; Webinars
            <ArrowRight className="h-4 w-4" />
          </Link>
        </FadeIn>
      </div>
    </div>
  );
}
