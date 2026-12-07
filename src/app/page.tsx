"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Calendar,
  Compass,
  FileCheck2,
  Heart,
  Images,
  Layers,
  Scale,
  ShieldCheck,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { JUDGING_RUBRIC } from "@/lib/competition/constants";
import { useLumina } from "@/lib/data/store";
import type { GallerySubmission } from "@/lib/data/mockData";
import { DarkroomLightbox } from "@/components/gallery/DarkroomLightbox";
import { HeroAuroraStage } from "@/components/home/HeroAuroraStage";
import { ProcessSpotlight } from "@/components/home/ProcessSpotlight";
import { TabbedFaq } from "@/components/home/TabbedFaq";

const PILLAR_CARDS = [
  {
    href: "/overview",
    icon: Compass,
    tag: "2 Tracks · 4 Categories",
    title: "Overview & Webinars",
    summary:
      "Young (≤18) and Open divisions, special awards, timeline, and free Dec 1–20 Zoom modules.",
    featured: false,
  },
  {
    href: "/rules",
    icon: Scale,
    tag: "100-Pt Rubric · RAW Audit",
    title: "Rules & Verification",
    summary:
      "Capture window, mandatory unedited RAW verification, permissible stacking, and ethics rules.",
    featured: false,
  },
  {
    href: "/gallery",
    icon: Images,
    tag: "Darkroom View · Voting",
    title: "Exhibition Gallery",
    summary:
      "Browse approved Sri Lankan astrophotographs with full EXIF telemetry and People's Choice voting.",
    featured: true,
  },
  {
    href: "/team",
    icon: Users,
    tag: "SEDS Juniors OC",
    title: "Team & Community",
    summary:
      "Direct contacts for the Organizing Committee, official email, and WhatsApp community support.",
    featured: false,
  },
];

const GUARANTEES_GRID = [
  {
    icon: ShieldCheck,
    title: "Single-Division Fairness",
    desc: "Young (≤18) and Open divisions locked per competitor for balanced judging.",
    featured: false,
  },
  {
    icon: FileCheck2,
    title: "Mandatory RAW Verification",
    desc: "Untouched camera RAW or original smartphone files audited privately.",
    featured: false,
  },
  {
    icon: Award,
    title: "100-Point Expert Rubric",
    desc: "Scored on Technical Quality, Processing, Composition, and Difficulty.",
    featured: false,
  },
  {
    icon: Video,
    title: "3 Zoom Masterclasses",
    desc: "Live Dec 1–20 technical webinars with local and international mentors.",
    featured: false,
  },
  {
    icon: Heart,
    title: "Verified Public Choice",
    desc: "Shortlisted showcase voting (Dec 28 – Jan 1) with strict anti-bot rules.",
    featured: true,
  },
  {
    icon: Trophy,
    title: "National Recognition",
    desc: "Virtual awarding ceremony (Jan 9) with trophies, keytags, and certificates.",
    featured: false,
  },
];

export default function HomePage() {
  const { submissions, announcements } = useLumina();
  const [selected, setSelected] = useState<GallerySubmission | null>(null);

  const showcase = submissions
    .filter((s) => s.status === "APPROVED" || s.status === "SHORTLISTED")
    .slice(0, 4);

  const currentIdx = selected
    ? showcase.findIndex((s) => s.id === selected.id)
    : -1;

  return (
    <div className="pb-4">
      {/* 1. Nocturnal Cobalt Aurora Hero + Clean Verified Exhibition Strip */}
      <HeroAuroraStage showcase={showcase} onSelectEntry={setSelected} />

      {/* 2. 4-Card Competition Pillars Row (Purpose-Built, Zero Fake UI Mockups) */}
      <section className="mx-auto max-w-[1160px] px-4 py-20 sm:px-6">
        <FadeIn className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <span className="kicker-pill">Explore Lumina &apos;26</span>
            <h2 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Built for Sri Lankan{" "}
              <span className="text-[#7E98B8]">
                students, astronomy clubs, and deep-sky imagers.
              </span>
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#9FB5D1] lg:col-span-5 lg:text-right">
            Every track, rule, webinar, and exhibition frame designed to honor
            authentic observational astronomy.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLAR_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <StaggerItem key={card.href}>
                <Link
                  href={card.href}
                  className={`group flex h-full flex-col justify-between rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 ${
                    card.featured ? "card-spotlight" : "glass-interactive"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                          card.featured
                            ? "border-blue-200/40 bg-white/15 text-white"
                            : "icon-glass text-blue-200"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight
                        className={`h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${
                          card.featured
                            ? "text-blue-100"
                            : "text-[#647D9E] group-hover:text-blue-200"
                        }`}
                      />
                    </div>

                    <p
                      className={`mt-6 font-mono text-[11px] ${
                        card.featured ? "text-blue-100/90" : "text-blue-300/90"
                      }`}
                    >
                      {card.tag}
                    </p>
                    <h3 className="mt-2 text-base font-semibold text-white">
                      {card.title}
                    </h3>
                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        card.featured ? "text-blue-100/80" : "text-[#9FB5D1]"
                      }`}
                    >
                      {card.summary}
                    </p>
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </section>

      {/* 3. 3-Step Interactive Competition Journey & Real Spec Sheet */}
      <ProcessSpotlight />

      {/* 4. 6-Cell Hairline Top-Beam Competition Guarantees Grid */}
      <section className="mx-auto max-w-[1120px] px-4 py-14 sm:px-6">
        <FadeIn>
          <div className="overflow-hidden rounded-3xl border border-blue-200/15 bg-[#001233]">
            <div className="grid divide-y divide-blue-200/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
              {GUARANTEES_GRID.map((cell, idx) => {
                const Icon = cell.icon;
                return (
                  <div
                    key={cell.title}
                    className={`beam-cell flex flex-col items-center px-7 py-10 text-center ${
                      cell.featured ? "beam-cell-active" : ""
                    } ${idx % 3 !== 2 ? "lg:border-r lg:border-blue-200/10" : ""} ${
                      idx < 3 ? "lg:border-b lg:border-blue-200/10" : ""
                    } ${idx % 2 === 0 ? "sm:border-r sm:border-blue-200/10 lg:border-r" : ""} ${
                      idx < 4 ? "sm:border-b sm:border-blue-200/10" : ""
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        cell.featured
                          ? "border-blue-200/45 bg-[#0466C8]/35 text-white shadow-[0_0_24px_rgba(4,102,200,0.65)]"
                          : "border-blue-200/15 bg-[#001845] text-blue-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">
                      {cell.title}
                    </h3>
                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#9FB5D1]">
                      {cell.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </FadeIn>
      </section>

      {/* 5. Asymmetric 100-Point Rubric Spotlight (Live Breakdown Bars, No Generic Illustration) */}
      <section className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6">
        <FadeIn>
          <div className="relative overflow-hidden rounded-3xl border border-blue-200/15 bg-[#001233]/95 p-8 sm:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="kicker-pill">Judging Precision</span>
                <h2 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                  <span className="text-[#7E98B8]">Transparent</span> Scientific
                  Evaluation{" "}
                  <span className="text-[#7E98B8]">Across Every Frame</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#9FB5D1]">
                  Every shortlisted photograph is audited against its untouched
                  RAW file and scored across four weighted pillars.
                </p>

                <div className="mt-8 flex items-baseline gap-4">
                  <span className="stat-cobalt-glow font-sans text-6xl font-bold tracking-[-0.04em] text-white sm:text-7xl">
                    100
                  </span>
                  <span className="text-lg font-medium text-blue-200">
                    Point Rubric
                  </span>
                </div>
              </div>

              {/* Right: Actual 4-Pillar Rubric Breakdown Card */}
              <div className="card-spotlight rounded-2xl p-6 sm:p-7 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-blue-200/15 pb-3 text-xs">
                  <span className="font-semibold text-white">
                    Official Judging Criteria
                  </span>
                  <Link
                    href="/rules"
                    className="font-mono text-[11px] text-blue-200 hover:text-white"
                  >
                    Full Rules →
                  </Link>
                </div>

                <div className="mt-5 space-y-4">
                  {JUDGING_RUBRIC.map((item) => (
                    <div key={item.key}>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-medium text-white">
                          {item.title}
                        </span>
                        <span className="font-mono tabular-nums text-blue-200">
                          {item.maxPoints} pts
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#001233]/80">
                        <div
                          className="glass-bar-fill h-full rounded-full"
                          style={{ width: `${item.maxPoints}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-blue-100/75">
                        {item.focus}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom 3-Column Competition Highlights Strip */}
            <div className="mt-10 grid gap-6 border-t border-blue-200/10 pt-8 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#2B85E4]" />
                <div>
                  <p className="text-xs font-semibold text-white">
                    1-Year Capture Window
                  </p>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    Images captured Jan 1 – Dec 28, 2026 across Sri Lanka.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#2B85E4]" />
                <div>
                  <p className="text-xs font-semibold text-white">
                    Young &amp; Open Tracks
                  </p>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    Up to 5 entries in Young (≤18) or 3/category in Open.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#2B85E4]" />
                <div>
                  <p className="text-xs font-semibold text-white">
                    Special Awards Included
                  </p>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    Best Mobile, Best Astroprocessor &amp; Most Popular.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* 6. Categorized Numbered FAQ & Live Updates */}
      <TabbedFaq announcements={announcements} />

      <DarkroomLightbox
        entry={selected}
        onClose={() => setSelected(null)}
        onPrev={
          currentIdx > 0 ? () => setSelected(showcase[currentIdx - 1]) : undefined
        }
        onNext={
          currentIdx >= 0 && currentIdx < showcase.length - 1
            ? () => setSelected(showcase[currentIdx + 1])
            : undefined
        }
      />
    </div>
  );
}
