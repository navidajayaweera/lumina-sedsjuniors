"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Compass,
  FileCheck2,
  Heart,
  Scale,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { HeroAuroraStage } from "@/components/home/HeroAuroraStage";
import { ProcessSpotlight } from "@/components/home/ProcessSpotlight";
import { TabbedFaq } from "@/components/home/TabbedFaq";

const PILLAR_CARDS = [
  {
    href: "/overview",
    icon: Compass,
    tag: "2 Tracks · 4 Categories",
    title: "Competition Overview",
    summary:
      "Young (≤18) and Open divisions, special awards, and official competition timeline.",
  },
  {
    href: "/rules",
    icon: Scale,
    tag: "100-Pt Rubric · RAW Audit",
    title: "Rules & Verification",
    summary:
      "Capture window, mandatory unedited RAW verification, permissible stacking, and ethics rules.",
  },
  {
    href: "/team",
    icon: Users,
    tag: "SEDS Juniors OC",
    title: "Committee & Contact",
    summary:
      "Direct contacts for the Organizing Committee and official SEDS Juniors email inquiries.",
  },
];

const GUARANTEES_GRID = [
  {
    icon: ShieldCheck,
    title: "Single-Division Fairness",
    desc: "Young (≤18) and Open divisions locked per competitor for balanced judging.",
  },
  {
    icon: FileCheck2,
    title: "Mandatory RAW Verification",
    desc: "Untouched camera RAW or original smartphone files audited privately.",
  },
  {
    icon: Award,
    title: "100-Point Expert Rubric",
    desc: "Scored on Technical Quality, Processing, Composition, and Difficulty.",
  },
  {
    icon: Compass,
    title: "4 Judged Categories",
    desc: "Deep Sky, Solar System, Nightscapes, and People & Space in Open.",
  },
  {
    icon: Heart,
    title: "Verified Public Choice",
    desc: "Shortlisted showcase voting (Dec 28 – Jan 1) with strict anti-bot rules.",
  },
  {
    icon: Trophy,
    title: "National Recognition",
    desc: "Virtual awarding ceremony (Jan 9) with trophies, keytags, and certificates.",
  },
];

export default function HomePage() {
  return (
    <div className="pb-4">
      {/* 1. Nocturnal Cobalt Aurora Hero + Dec 14 Submissions Countdown */}
      <HeroAuroraStage />

      {/* 2. 3-Card Competition Pillars Row */}
      <section className="mx-auto max-w-[1160px] px-4 py-20 sm:px-6">
        <FadeIn className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Built for Sri Lankan{" "}
              <span className="text-[#7E98B8]">
                students, astronomy clubs, and deep-sky imagers.
              </span>
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#9FB5D1] lg:col-span-5 lg:text-right">
            Every track, rule, and evaluation criterion designed to honor
            authentic observational astronomy.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PILLAR_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <StaggerItem key={card.href}>
                <Link
                  href={card.href}
                  className="card-spotlight-hover group flex h-full flex-col justify-between rounded-3xl p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="icon-glass flex h-11 w-11 items-center justify-center rounded-2xl text-blue-200 transition-colors duration-300 group-hover:border-blue-200/40 group-hover:bg-white/15 group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#647D9E] transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-200" />
                    </div>

                    <p className="mt-6 font-mono text-[11px] text-blue-300/90 transition-colors duration-300 group-hover:text-blue-100/90">
                      {card.tag}
                    </p>
                    <h3 className="mt-2 text-base font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1] transition-colors duration-300 group-hover:text-blue-100/80">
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
                    className={`beam-cell group flex flex-col items-center px-7 py-10 text-center ${
                      idx < 3 ? "beam-cell-up" : ""
                    } ${idx % 3 !== 2 ? "lg:border-r lg:border-blue-200/10" : ""} ${
                      idx < 3 ? "lg:border-b lg:border-blue-200/10" : ""
                    } ${idx % 2 === 0 ? "sm:border-r sm:border-blue-200/10 lg:border-r" : ""} ${
                      idx < 4 ? "sm:border-b sm:border-blue-200/10" : ""
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200/15 bg-[#001845] text-blue-300 transition-all duration-300 group-hover:border-blue-200/45 group-hover:bg-[#0466C8]/35 group-hover:text-white group-hover:shadow-[0_0_24px_rgba(4,102,200,0.65)]">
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

      {/* 5. Categorized Numbered FAQ */}
      <TabbedFaq />
    </div>
  );
}
