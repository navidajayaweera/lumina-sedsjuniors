import React from "react";
import Link from "next/link";
import { ArrowRight, Award, Check, Sparkles, Telescope, Users } from "lucide-react";
import {
  OPEN_CATEGORIES,
  SPECIAL_OPEN_AWARDS,
} from "@/lib/competition/constants";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { HomeTimeline } from "@/components/home/HomeTimeline";

const OVERVIEW_ANCHORS = [
  { href: "#tracks", label: "Tracks" },
  { href: "#categories", label: "Open Categories" },
  { href: "#special-awards", label: "Special Awards" },
  { href: "#timeline", label: "Timeline" },
];

const YOUNG_AWARDS = [
  "Young Astrophotographer of the Year – Sri Lanka 2026 (overall top performer across all 5 submissions)",
  "Best Amateur Astrophotograph of the Year 2026 (Young Category) — 1st Place, 1st Runner-Up, and 2nd Runner-Up",
];

const OPEN_AWARDS = [
  "Astrophotographer of the Year – Sri Lanka 2026 (overall top performer across all categories and submissions)",
  "Best Astrophotograph of the Year 2026 — 1st Place, 1st Runner-Up, and 2nd Runner-Up",
  "Category Awards in each of the 4 categories — Best Photograph, 1st Runner-Up, and 2nd Runner-Up",
];

export default function OverviewPage() {
  return (
    <div className="pb-12">
      {/* Subtle Top Cobalt Page Glow Header */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-10 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[400px] opacity-60"
        />
        <FadeIn immediate className="relative mx-auto max-w-[860px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Lumina &apos;26{" "}
            <span className="text-[#7E98B8]">Overview</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#9FB5D1] sm:text-base">
            Open to all Sri Lankan citizens with an interest in
            astrophotography, from school students to working professionals.
          </p>

          <div className="mt-7 inline-flex flex-wrap justify-center gap-2">
            {OVERVIEW_ANCHORS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="glass-capsule rounded-full px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-blue-300/45 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </div>
        </FadeIn>
      </section>

      {/* Competition Tracks */}
      <section
        id="tracks"
        className="scroll-mt-28 mx-auto max-w-[1060px] px-4 py-12 sm:px-6"
      >
        <FadeIn className="text-center">
          <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
            Competition{" "}
            <span className="text-[#7E98B8]">Tracks</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#9FB5D1] sm:text-[15px]">
            The competition is divided into two separate tracks, and each
            individual may participate in only one track.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Track 1: Young Competition */}
          <StaggerItem>
            <div className="glass flex h-full flex-col rounded-3xl p-7 transition-colors duration-300 hover:border-blue-300/30 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-blue-200">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="text-lg font-semibold text-white sm:text-xl">
                    Young Competition (Under 18)
                  </h3>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                  Age ≤ 18 as of Dec 31, 2026
                </span>
                <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                  Max 5 Photographs
                </span>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                Exclusively for participants aged 18 or younger as of December
                31, 2026. All submitted photographs are evaluated together in a
                single judging pool with no subcategories.
              </p>

              <div className="mt-6 flex-1 border-t border-blue-200/15 pt-5">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-blue-300/85">
                  Awards
                </h4>
                <ul className="mt-3.5 space-y-3 text-sm leading-relaxed text-[#B8CBE3]">
                  {YOUNG_AWARDS.map((award) => (
                    <li key={award} className="flex items-start gap-2.5">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-blue-300" />
                      <span>{award}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/submit?track=YOUNG"
                className="glass-interactive mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
              >
                Enter Young Track
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </StaggerItem>

          {/* Track 2: Open Competition */}
          <StaggerItem>
            <div className="glass flex h-full flex-col rounded-3xl p-7 transition-colors duration-300 hover:border-blue-300/30 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-blue-200">
                    <Users className="h-4 w-4" />
                  </div>
                  <h3 className="text-lg font-semibold text-white sm:text-xl">
                    Open Competition
                  </h3>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                  All Ages
                </span>
                <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                  4 Categories · Max 3 / Category (12 Total)
                </span>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                Open to all Sri Lankan citizens regardless of age, including
                participants aged 18 or below who choose not to enter the Young
                Competition.
              </p>

              <div className="mt-6 flex-1 border-t border-blue-200/15 pt-5">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-blue-300/85">
                  Awards
                </h4>
                <ul className="mt-3.5 space-y-3 text-sm leading-relaxed text-[#B8CBE3]">
                  {OPEN_AWARDS.map((award) => (
                    <li key={award} className="flex items-start gap-2.5">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-blue-300" />
                      <span>{award}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/submit?track=OPEN"
                className="cta-primary mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold"
              >
                Enter Open Track
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </StaggerItem>
        </StaggerGroup>
      </section>

      {/* 4 Open Categories Grid */}
      <section
        id="categories"
        className="scroll-mt-28 mx-auto max-w-[1060px] px-4 py-12 sm:px-6"
      >
        <FadeIn className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Open{" "}
              <span className="text-[#7E98B8]">Categories</span>
            </h2>
            <p className="mt-2 text-sm text-[#9FB5D1] sm:text-[15px]">
              Four judged categories awarding Best Photograph, 1st
              Runner-Up, and 2nd Runner-Up.
            </p>
          </div>
          <p className="font-mono text-xs text-blue-300">
            Max 3 entries per category · 12 total
          </p>
        </FadeIn>

        <StaggerGroup className="mt-8 grid gap-5 md:grid-cols-2">
          {OPEN_CATEGORIES.map((cat) => (
            <StaggerItem key={cat.id}>
              <Link
                href={`/submit?track=OPEN&category=${cat.id}`}
                className="glass-subtle group flex h-full flex-col justify-between rounded-3xl p-6 transition-colors duration-300 hover:border-blue-300/35 sm:p-7"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-blue-200 transition-colors group-hover:text-white">
                      <Telescope className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-semibold text-white sm:text-lg">
                      {cat.name}
                    </h3>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-blue-200/10 pt-4 text-xs">
                  <span className="text-[#7E98B8]">
                    Best Photograph · 1st &amp; 2nd Runner-Up
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-blue-200 group-hover:text-white">
                    Submit
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* Special Awards */}
      <section
        id="special-awards"
        className="scroll-mt-28 mx-auto max-w-[1060px] px-4 py-12 sm:px-6"
      >
        <FadeIn className="text-center">
          <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
            Special{" "}
            <span className="text-[#7E98B8]">Awards</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#9FB5D1] sm:text-[15px]">
            Three special awards presented across the competition. Participants
            opt in via the corresponding checkboxes on the official submission
            form.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-8 grid gap-5 md:grid-cols-3">
          {SPECIAL_OPEN_AWARDS.map((award) => (
            <StaggerItem key={award.id}>
              <div className="glass-subtle flex h-full flex-col rounded-3xl p-6 transition-colors duration-300 hover:border-blue-300/30 sm:p-7">
                <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                  <Award className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white sm:text-lg">
                  {award.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#B8CBE3]">
                  {award.detail}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* Scroll-Linked Competition Timeline */}
      <div id="timeline" className="scroll-mt-24">
        <HomeTimeline />
      </div>
    </div>
  );
}
