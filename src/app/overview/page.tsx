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
  OFFICIAL_WEBINAR_MODULES,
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

function formatWebinarDateRange(startIso: string | null, endIso: string | null) {
  if (!startIso) return "Dec 1 – Dec 20, 2026 · Via Zoom";
  try {
    const start = new Date(startIso);
    const datePart = start.toLocaleDateString("en-LK", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Colombo",
    });
    const startTime = start.toLocaleTimeString("en-LK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Colombo",
    });
    if (!endIso) return `${datePart} · ${startTime} IST`;
    const end = new Date(endIso);
    const endTime = end.toLocaleTimeString("en-LK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Colombo",
    });
    return `${datePart} · ${startTime} – ${endTime} IST`;
  } catch {
    return "Dec 1 – Dec 20, 2026 · Via Zoom";
  }
}

export default function OverviewPage() {
  const { webinars, speakers } = useLumina();

  const displayedWebinars =
    webinars.length > 0
      ? webinars
      : OFFICIAL_WEBINAR_MODULES.map((m, i) => ({
          id: m.id,
          moduleCode: m.moduleCode,
          title: m.title,
          description: m.description,
          scheduledStart: null,
          scheduledEnd: null,
          status: "UPCOMING" as const,
          zoomUrl: null,
          youtubeReplayUrl: null,
          speakerNames: [],
          displayOrder: i + 1,
        }));

  return (
    <div className="pb-8">
      {/* Subtle Top Cobalt Page Glow Header */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-12 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-65"
        />
        <FadeIn className="relative mx-auto max-w-[920px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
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

      {/* Tiered Track Comparison Cards */}
      <section
        id="tracks"
        className="scroll-mt-28 mx-auto max-w-[1160px] px-4 py-12 sm:px-6"
      >
        <FadeIn className="text-center">
          <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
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
            <div className="card-spotlight-hover flex h-full flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Young Competition
                  </span>
                  <span className="font-mono text-[11px] text-blue-300/90">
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
                    "Young Astrophotographer of the Year Sri Lanka 2026",
                    "Best Amateur Astrophotograph of the Year 2026 (Winner, Runner-up, 2nd Runner-up)",
                    "Most Popular Photograph",
                    "All astrophotography subjects accepted",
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

          {/* Tier 2: Featured Open Competition */}
          <FadeIn delay={0.08}>
            <div className="card-spotlight-hover flex h-full flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    Open Competition
                  </span>
                  <span className="font-mono text-[11px] text-blue-300/90">
                    Flagship
                  </span>
                </div>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold tabular-nums text-white">
                    12
                  </span>
                  <span className="text-xs text-[#7E98B8]">
                    max entries (3 / category)
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                  Open to anyone, including Young Competition participants,
                  across 4 judged categories.
                </p>

                <Link
                  href="/submit?track=OPEN"
                  className="cta-primary mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold"
                >
                  Enter Open Track
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <ul className="mt-6 space-y-3 border-t border-blue-200/15 pt-6 text-xs text-slate-300">
                  {[
                    "Astrophotographer of the Year Sri Lanka 2026",
                    "Best Astrophotograph of the Year 2026 (Winner, Runner-up, 2nd Runner-up)",
                    "4 Judged Categories with Winner & Runner-up honors",
                    "Eligible for Best Mobile & Best Astroprocessor awards",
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

          {/* Tier 3: Special Awards */}
          <FadeIn delay={0.14}>
            <div className="card-spotlight-hover flex h-full flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Special Awards
                  </span>
                  <span className="font-mono text-[11px] text-blue-300/90">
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
                  processors, and public favorites.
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
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
              Four Judged{" "}
              <span className="text-[#7E98B8]">Categories</span>
            </h2>
          </div>
          <p className="font-mono text-xs text-blue-300">
            Up to 3 entries per category · 12 max
          </p>
        </FadeIn>

        <StaggerGroup className="mt-8 grid gap-5 md:grid-cols-2">
          {OPEN_CATEGORIES.map((cat) => (
            <StaggerItem key={cat.id}>
              <Link
                href={`/submit?track=OPEN&category=${cat.id}`}
                className="card-spotlight-hover group flex h-full flex-col justify-between rounded-3xl p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                      <Telescope className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-[11px] text-blue-300/80">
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
                    Category Best · Runner-up · 2nd Runner-up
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

      {/* Educational Webinars (3 Official Modules from overview.md) */}
      <section
        id="webinars"
        className="scroll-mt-28 mx-auto max-w-[1160px] px-4 py-16 sm:px-6"
      >
        <FadeIn className="text-center">
          <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
            Zoom{" "}
            <span className="text-[#7E98B8]">Webinar Modules</span>
          </h2>
          <p className="mt-2 font-mono text-xs text-blue-300">
            December 1 – 20, 2026 · Conducted virtually via Zoom
          </p>
        </FadeIn>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {displayedWebinars.map((webinar) => {
            const hasSchedule = Boolean(
              webinar.scheduledStart && webinar.scheduledEnd
            );
            const hasZoom = Boolean(
              webinar.zoomUrl && !webinar.zoomUrl.includes("placeholder")
            );
            const hasReplay = Boolean(webinar.youtubeReplayUrl);

            return (
              <FadeIn key={webinar.id}>
                <div className="card-spotlight-hover flex h-full flex-col justify-between rounded-3xl p-7">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-blue-200">
                        {webinar.moduleCode}
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          webinar.status === "LIVE"
                            ? "text-rose-300"
                            : webinar.status === "RECORDED"
                            ? "text-emerald-300"
                            : "text-blue-300/85"
                        }`}
                      >
                        {webinar.status === "LIVE"
                          ? "Live Now"
                          : webinar.status === "RECORDED"
                          ? "Recorded"
                          : "Upcoming"}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-white">
                      {webinar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                      {webinar.description}
                    </p>
                    <p className="mt-3 font-mono text-[11px] text-[#7E98B8]">
                      {formatWebinarDateRange(
                        webinar.scheduledStart,
                        webinar.scheduledEnd
                      )}
                    </p>
                    {webinar.speakerNames.length > 0 && (
                      <p className="mt-1 text-xs text-blue-200">
                        Speaker: {webinar.speakerNames.join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2.5">
                    {webinar.status === "RECORDED" && hasReplay ? (
                      <a
                        href={webinar.youtubeReplayUrl!}
                        target="_blank"
                        rel="noreferrer"
                        className="cta-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        Watch Replay
                      </a>
                    ) : hasZoom ? (
                      <a
                        href={webinar.zoomUrl!}
                        target="_blank"
                        rel="noreferrer"
                        className="cta-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join Zoom
                      </a>
                    ) : (
                      <span className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs text-[#9FB5D1]">
                        <Video className="h-3.5 w-3.5 text-blue-300" />
                        Zoom Link Announced Soon
                      </span>
                    )}

                    {hasSchedule && (
                      <a
                        href={`/api/webinars/${webinar.id}/ics`}
                        className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs text-slate-200 transition-colors hover:border-blue-300/40 hover:text-white"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-blue-300" />
                        Add .ics
                      </a>
                    )}
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>

        {/* Speakers Row — Only rendered when confirmed speakers exist in Supabase */}
        {speakers.length > 0 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {speakers.map((speaker) => (
              <div
                key={speaker.id}
                className="card-spotlight-hover card-spotlight-soft rounded-2xl p-5"
              >
                <p className="text-sm font-semibold text-white">
                  {speaker.name}
                </p>
                <p className="mt-1 text-xs text-blue-300">
                  {speaker.affiliation}
                </p>
                <p className="mt-0.5 text-[11px] text-[#8FA8C8]">
                  {speaker.country}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
