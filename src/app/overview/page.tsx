"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarPlus,
  Check,
  PlayCircle,
  Telescope,
  Video,
} from "lucide-react";
import {
  OPEN_CATEGORIES,
  SPECIAL_OPEN_AWARDS,
} from "@/lib/competition/constants";
import { useLumina } from "@/lib/data/store";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { HomeTimeline } from "@/components/home/HomeTimeline";

export default function OverviewPage() {
  const { webinars, speakers } = useLumina();

  return (
    <div className="pb-8">
      {/* Subtle Top Cobalt Page Glow Header */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-12 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-65"
        />
        <FadeIn className="relative mx-auto max-w-[920px] text-center">
          <span className="kicker-pill">Competition &amp; Education</span>
          <h1 className="mt-5 text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Lumina &apos;26{" "}
            <span className="text-[#7E98B8]">Overview</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#9FB5D1] sm:text-base">
            Nationwide virtual astrophotography competition &amp; Zoom webinar
            series organized by SEDS Juniors Sri Lanka.
          </p>

          <div className="mt-7 inline-flex flex-wrap justify-center gap-2">
            {[
              { href: "#tracks", label: "Tracks & Awards" },
              { href: "#categories", label: "Open Categories" },
              { href: "#timeline", label: "Timeline" },
              { href: "#webinars", label: "Webinars" },
            ].map((item) => (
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

      {/* Tiered Track Comparison Cards (Reference 3 "A Plan for Every Need" Style) */}
      <section
        id="tracks"
        className="scroll-mt-28 mx-auto max-w-[1160px] px-4 py-12 sm:px-6"
      >
        <FadeIn className="text-center">
          <span className="kicker-pill">Divisions &amp; Awards</span>
          <h2 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
            Choose Your{" "}
            <span className="text-[#7E98B8]">Competition Track</span>
          </h2>
          <p className="mt-2 text-sm text-[#7E98B8]">
            Each competitor enters one division only — locked upon first
            submission.
          </p>
        </FadeIn>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {/* Tier 1: Young Competition */}
          <FadeIn>
            <div className="glass flex h-full flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Young Competition
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#002855]/55 px-2.5 py-0.5 font-mono text-[10px] text-blue-200">
                    Age ≤ 18
                  </span>
                </div>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold tabular-nums text-white">
                    5
                  </span>
                  <span className="text-xs text-[#7E98B8]">
                    max entries total
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                  For school students aged 18 and below on December 28, 2026.
                </p>

                <Link
                  href="/submit?track=YOUNG"
                  className="glass-interactive mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
                >
                  Enter Young Track
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <ul className="mt-6 space-y-3 border-t border-blue-200/15 pt-6 text-xs text-slate-300">
                  {[
                    "Young Astrophotographer of the Year 2026",
                    "Best Amateur Astrophotograph (1st / 2nd / 3rd)",
                    "Most Popular Photograph (Public Choice)",
                    "All subjects accepted (DSO, Lunar, Nightscapes, Mobile)",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </FadeIn>

          {/* Tier 2: Featured Open Competition (Strong Electric Cobalt Spotlight Card) */}
          <FadeIn delay={0.08}>
            <div className="card-spotlight relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    Open Competition
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#001233]">
                    <Award className="h-3 w-3 text-[#0466C8]" />
                    Flagship
                  </span>
                </div>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold tabular-nums text-white">
                    12
                  </span>
                  <span className="text-xs text-blue-100/80">
                    max entries (3 / category)
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-blue-100/85">
                  Open to all Sri Lankan astrophotographers across 4 judged
                  categories.
                </p>

                <Link
                  href="/submit?track=OPEN"
                  className="cta-primary mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold"
                >
                  Enter Open Track
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <ul className="mt-6 space-y-3 border-t border-white/15 pt-6 text-xs text-blue-50">
                  {[
                    "Astrophotographer of the Year Sri Lanka 2026",
                    "Best Astrophotograph of the Year (1st / 2nd / 3rd)",
                    "4 Judged Categories with Winner & Runner-up honors",
                    "Eligible for Best Mobile & Best Astroprocessor awards",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-200" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </FadeIn>

          {/* Tier 3: Special Awards & SEDS Juniors */}
          <FadeIn delay={0.14}>
            <div className="glass flex h-full flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Special Awards
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#002855]/55 px-2.5 py-0.5 font-mono text-[10px] text-blue-200">
                    3 Honors
                  </span>
                </div>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold tabular-nums text-white">
                    3
                  </span>
                  <span className="text-xs text-[#7E98B8]">
                    cross-category titles
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                  Additional distinctions recognizing mobile imagers, data
                  processors, and community favorites.
                </p>

                <Link
                  href="/rules"
                  className="glass-interactive mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
                >
                  View Judging Rules
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <ul className="mt-6 space-y-3 border-t border-blue-200/15 pt-6 text-xs text-slate-300">
                  {SPECIAL_OPEN_AWARDS.map((award) => (
                    <li key={award.id} className="flex items-start gap-2.5">
                      <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300" />
                      <span>
                        <strong className="font-medium text-white">
                          {award.title}:
                        </strong>{" "}
                        {award.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* 4 Open Categories Bento Grid */}
      <section
        id="categories"
        className="scroll-mt-28 mx-auto max-w-[1160px] px-4 py-14 sm:px-6"
      >
        <FadeIn className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="kicker-pill">Open Division</span>
            <h2 className="mt-4 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
              Four Judged{" "}
              <span className="text-[#7E98B8]">Categories</span>
            </h2>
          </div>
          <p className="font-mono text-xs text-blue-300">
            Up to 3 entries per category · 12 max
          </p>
        </FadeIn>

        <StaggerGroup className="mt-8 grid gap-5 md:grid-cols-2">
          {OPEN_CATEGORIES.map((cat, idx) => (
            <StaggerItem key={cat.id}>
              <Link
                href={`/submit?track=OPEN&category=${cat.id}`}
                className={`group flex h-full flex-col justify-between rounded-3xl p-7 transition-all duration-300 hover:-translate-y-1 ${
                  idx === 0 ? "card-spotlight" : "glass-interactive"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                      <Telescope className="h-4 w-4" />
                    </div>
                    <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1 font-mono text-[11px] text-blue-200">
                      3 max
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-white">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-blue-200/15 pt-4 text-xs">
                  <span className="text-[#7E98B8]">
                    Winner · Runner-up · 2nd Runner-up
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

      {/* Scroll-Linked Competition Timeline */}
      <div id="timeline" className="scroll-mt-24">
        <HomeTimeline />
      </div>

      {/* Educational Webinars & Speakers */}
      <section
        id="webinars"
        className="scroll-mt-28 mx-auto max-w-[1160px] px-4 py-16 sm:px-6"
      >
        <FadeIn className="text-center">
          <span className="kicker-pill">Education Series</span>
          <h2 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
            Zoom{" "}
            <span className="text-[#7E98B8]">Webinar Modules</span>
          </h2>
          <p className="mt-2 font-mono text-xs text-blue-300">
            December 1 – 20, 2026 · Free Nationwide Access
          </p>
        </FadeIn>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {webinars.map((webinar) => (
            <FadeIn key={webinar.id}>
              <div
                className={`flex h-full flex-col justify-between rounded-3xl p-7 ${
                  webinar.status === "LIVE" ? "card-spotlight" : "glass"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-blue-200">
                      {webinar.dateLabel}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        webinar.status === "LIVE"
                          ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                          : webinar.status === "RECORDED"
                          ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                          : "border-blue-300/30 bg-blue-500/15 text-blue-200"
                      }`}
                    >
                      {webinar.status === "LIVE"
                        ? "Live Now"
                        : webinar.status === "RECORDED"
                        ? "Replay"
                        : "Upcoming"}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-white">
                    {webinar.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#9FB5D1]">
                    {webinar.speakerNames.join(", ")} · {webinar.timeLabel}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  {webinar.status === "RECORDED" && webinar.youtubeReplayUrl ? (
                    <a
                      href={webinar.youtubeReplayUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="cta-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Watch Replay
                    </a>
                  ) : (
                    <a
                      href={webinar.zoomUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="cta-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Zoom
                    </a>
                  )}
                  <a
                    href={`/api/webinars/${webinar.id}/ics`}
                    className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs text-slate-200 transition-colors hover:border-blue-300/40 hover:text-white"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-blue-300" />
                    Add .ics
                  </a>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        {/* Speakers Row */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {speakers.map((speaker) => (
            <div key={speaker.id} className="glass-subtle rounded-2xl p-5">
              <p className="text-sm font-semibold text-white">{speaker.name}</p>
              <p className="mt-1 text-xs text-blue-300">
                {speaker.affiliation}
              </p>
              <p className="mt-0.5 text-[11px] text-[#647D9E]">
                {speaker.country}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
