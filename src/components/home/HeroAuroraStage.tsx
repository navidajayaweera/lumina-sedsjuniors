"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { FadeIn } from "@/components/motion/MotionPrimitives";
import { LuminaLogoGlow } from "@/components/home/LuminaLogoGlow";

const SUBMISSIONS_OPEN_ISO = "2026-12-14T00:00:00+05:30";
const SUBMISSIONS_CLOSE_ISO = "2026-12-31T23:59:59+05:30";

function getCountdownState(now: Date) {
  const nowMs = now.getTime();
  const openMs = Date.parse(SUBMISSIONS_OPEN_ISO);
  const closeMs = Date.parse(SUBMISSIONS_CLOSE_ISO);

  let label = "Submissions Opening in";
  let diff = 0;

  if (nowMs < openMs) {
    label = "Submissions Opening in";
    diff = openMs - nowMs;
  } else if (nowMs <= closeMs) {
    label = "Submissions Closing in";
    diff = closeMs - nowMs;
  } else {
    label = "Submissions Closed";
    diff = 0;
  }

  const totalSeconds = Math.floor(Math.max(0, diff) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    label,
    units: [
      { label: "Days", value: String(days).padStart(2, "0") },
      { label: "Hours", value: String(hours).padStart(2, "0") },
      { label: "Minutes", value: String(minutes).padStart(2, "0") },
      { label: "Seconds", value: String(seconds).padStart(2, "0") },
    ],
  };
}

// Deterministic starfield grouped into 1 static layer + 3 gentle twinkle groups
// (renders 130 stars inside 1 lightweight SVG instead of 130 individually animated DOM nodes)
const STAR_GROUPS = (() => {
  let seed = 26;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const staticStars: { x: number; y: number; r: number; o: number }[] = [];
  const twinkleA: { x: number; y: number; r: number; o: number }[] = [];
  const twinkleB: { x: number; y: number; r: number; o: number }[] = [];
  const twinkleC: { x: number; y: number; r: number; o: number }[] = [];

  for (let i = 0; i < 130; i++) {
    const star = {
      x: Number((rand() * 1440).toFixed(1)),
      y: Number((rand() * 720).toFixed(1)),
      r: Number((0.45 + rand() * 0.95).toFixed(2)),
      o: Number((0.25 + rand() * 0.65).toFixed(2)),
    };
    const mod = i % 10;
    if (mod === 0) twinkleA.push(star);
    else if (mod === 3) twinkleB.push(star);
    else if (mod === 7) twinkleC.push(star);
    else staticStars.push(star);
  }
  return { staticStars, twinkleA, twinkleB, twinkleC };
})();

export function HeroAuroraStage() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = now
    ? getCountdownState(now)
    : {
        label: "Submissions Countdown",
        units: [
          { label: "Days", value: "--" },
          { label: "Hours", value: "--" },
          { label: "Minutes", value: "--" },
          { label: "Seconds", value: "--" },
        ],
      };

  return (
    <section className="relative -mt-20 overflow-hidden pb-16 pt-40 sm:-mt-24 sm:pt-52">
      {/* Full-bleed Nocturnal Cobalt-Sapphire Aurora Sky-Wash */}
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[760px]"
      />

      {/* Subtle Diagonal Meteor Streak */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[12%] top-[12%] hidden h-px w-[340px] -rotate-[32deg] opacity-45 md:block"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(147, 197, 253, 0.55) 45%, #ffffff 100%)",
          boxShadow: "0 0 12px rgba(147, 197, 253, 0.65)",
        }}
      />

      {/* Scenic Hero Backdrop: Masked at bottom to dissolve seamlessly into CosmicBackdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden"
        style={{
          height: "min(100svh, 100%)",
          maskImage:
            "linear-gradient(to bottom, black 0%, black 66%, transparent 98%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 66%, transparent 98%)",
        }}
      >
        {/* Layer 0: Starfield + Milky Way nebula wash */}
        <div className="absolute inset-0 z-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 26% at 24% 24%, rgba(96,165,250,0.20) 0%, transparent 70%), radial-gradient(ellipse 50% 22% at 62% 40%, rgba(56,120,220,0.16) 0%, transparent 72%), radial-gradient(ellipse 70% 18% at 40% 12%, rgba(147,197,253,0.10) 0%, transparent 75%)",
            }}
          />
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 1440 880"
            preserveAspectRatio="xMidYMin slice"
          >
            <g>
              {STAR_GROUPS.staticStars.map((s, i) => (
                <circle
                  key={i}
                  cx={s.x}
                  cy={s.y}
                  r={s.r}
                  fill="#ffffff"
                  fillOpacity={s.o}
                />
              ))}
            </g>
            <g className="star-twinkle-a">
              {STAR_GROUPS.twinkleA.map((s, i) => (
                <circle
                  key={i}
                  cx={s.x}
                  cy={s.y}
                  r={s.r * 1.1}
                  fill="#e0f2fe"
                  fillOpacity={s.o}
                />
              ))}
            </g>
            <g className="star-twinkle-b">
              {STAR_GROUPS.twinkleB.map((s, i) => (
                <circle
                  key={i}
                  cx={s.x}
                  cy={s.y}
                  r={s.r * 1.1}
                  fill="#ffffff"
                  fillOpacity={s.o}
                />
              ))}
            </g>
            <g className="star-twinkle-c">
              {STAR_GROUPS.twinkleC.map((s, i) => (
                <circle
                  key={i}
                  cx={s.x}
                  cy={s.y}
                  r={s.r * 1.1}
                  fill="#bfdbfe"
                  fillOpacity={s.o}
                />
              ))}
            </g>
          </svg>
        </div>

        {/* Moon: clean cut-out disc with layered glow that bleeds into the sky */}
        <div className="absolute right-[6%] top-[15%] z-[1] select-none sm:right-[7%] sm:top-[11%] lg:right-[8%] lg:top-[10%]">
          <div
            className="absolute left-1/2 top-1/2 h-[320%] w-[320%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(219,234,254,0.40) 0%, rgba(147,197,253,0.26) 18%, rgba(59,130,246,0.16) 36%, rgba(4,102,200,0.07) 54%, transparent 70%)",
            }}
          />
          <div className="relative aspect-square w-[84px] overflow-hidden rounded-full shadow-[0_0_24px_6px_rgba(219,234,254,0.55),0_0_80px_26px_rgba(96,165,250,0.36)] sm:w-[120px] md:w-[150px] lg:w-[13vw] lg:max-w-[220px]">
            {/* Over-scaled so the soft dark limb of the cut-out is cropped away */}
            <img
              src="/hero/moon-clean.webp"
              alt=""
              draggable={false}
              decoding="async"
              fetchPriority="high"
              className="h-full w-full scale-[1.1] object-cover brightness-110"
            />
          </div>
        </div>

        {/* Atmospheric haze behind the ridge (pure radial gradients, zero blur filter cost) */}
        <div
          className="absolute inset-x-0 bottom-[14%] z-[2] h-[380px] sm:bottom-[2%] sm:h-[460px] lg:h-[520px]"
          style={{
            background:
              "radial-gradient(ellipse 62% 54% at 76% 52%, rgba(147,197,253,0.18) 0%, rgba(4,102,200,0.11) 42%, transparent 74%), radial-gradient(ellipse 58% 50% at 22% 70%, rgba(3,83,164,0.22) 0%, transparent 74%)",
          }}
        />

        {/* Continuous ridge: mirrored copy on the left + main copy on the right overlap with no gap */}
        <img
          src="/hero/mountain.webp"
          alt=""
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className="absolute bottom-[16%] left-[-12%] z-[3] h-auto w-[125%] -scale-x-100 select-none opacity-85 brightness-[0.8] sm:bottom-0 sm:left-0 sm:w-[78%] sm:opacity-80 sm:brightness-[0.75] lg:w-[62%]"
        />
        <img
          src="/hero/mountain.webp"
          alt=""
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className="absolute bottom-[16%] right-[-14%] z-[4] h-auto w-[135%] select-none opacity-95 contrast-[1.05] sm:bottom-0 sm:right-0 sm:w-[88%] sm:opacity-90 lg:w-[74%]"
        />

        {/* Atmospheric valley haze between the background mountains and foreground ridge */}
        <div
          className="absolute inset-x-0 bottom-[14%] z-[5] h-[200px] sm:bottom-0 sm:h-[240px] lg:h-[280px]"
          style={{
            background:
              "radial-gradient(ellipse 85% 65% at 45% 85%, rgba(147,197,253,0.16) 0%, rgba(59,130,246,0.11) 45%, transparent 76%), linear-gradient(to top, rgba(2,62,125,0.22) 0%, rgba(4,102,200,0.11) 45%, transparent 100%)",
          }}
        />

        {/* Photographer sits on the same baseline as the ridge, rock extending to left edge */}
        <div className="absolute bottom-[19%] left-0 z-[6] w-[82vw] max-w-[410px] select-none sm:bottom-[6%] sm:w-[55vw] sm:max-w-[660px] lg:bottom-[7%] lg:w-[46vw] lg:max-w-[860px]">
          {/* Soft hazy glow anchored directly behind the photographer silhouette for clear separation */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[53%] top-[30%] z-0 h-[108%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full sm:top-[36%] sm:h-[104%] sm:w-[84%]"
            style={{
              background:
                "radial-gradient(ellipse 58% 54% at 50% 50%, rgba(186,230,253,0.28) 0%, rgba(125,211,252,0.15) 36%, rgba(59,130,246,0.07) 60%, transparent 78%)",
            }}
          />
          <img
            src="/hero/photographer.webp"
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority="high"
            className="relative z-10 h-auto w-full"
          />
        </div>

        {/* Mobile bottom dissolve so elevated mountains & photographer base blend seamlessly into void */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[7] h-[24%] sm:hidden"
          style={{
            background:
              "linear-gradient(to top, #020817 58%, rgba(2, 8, 23, 0.72) 80%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 text-center sm:px-6">
        {/* Official Lumina '26 Logo + Hero Title */}
        <FadeIn immediate delay={0.04} yOffset={14}>
          <h1 className="mx-auto mt-2 max-w-4xl text-center">
            <span className="sr-only">LUMINA &apos;26 — </span>
            <LuminaLogoGlow
              src="/logos/lumina-logo.webp"
              alt="LUMINA '26"
              className="mx-auto w-[300px] max-w-[88vw] sm:w-[480px] lg:w-[620px]"
              imgClassName="object-contain drop-shadow-[0_0_28px_rgba(4,102,200,0.45)]"
            />
          </h1>
        </FadeIn>

        {/* Concise Subtitle + SEDS Juniors Logo */}
        <FadeIn immediate delay={0.12} yOffset={14}>
          <div className="mx-auto mt-4 flex flex-col items-center gap-3">
            <p className="max-w-xl text-sm leading-relaxed text-blue-100/80 sm:text-base">
              Premiere Astrophotography Competition by SEDS Juniors Sri Lanka
            </p>
            <img
              src="/logos/seds-juniors-logo.webp"
              alt="SEDS Juniors Sri Lanka"
              width={104}
              height={48}
              decoding="async"
              fetchPriority="high"
              className="h-10 w-auto object-contain opacity-95 sm:h-12"
            />
          </div>
        </FadeIn>

        {/* Primary & Secondary CTAs */}
        <FadeIn immediate delay={0.18} yOffset={14}>
          <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <Link
              href="/submit"
              className="cta-primary inline-flex h-12 w-[252px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold"
            >
              Submit Photograph
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>

            <Link
              href="/overview"
              className="glass-interactive inline-flex h-12 w-[252px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-medium text-slate-100"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-blue-300" />
              Competition Overview
            </Link>
          </div>
        </FadeIn>

        {/* Live Submission Window Countdown */}
        <FadeIn immediate delay={0.24} yOffset={16}>
          <div className="mx-auto mt-20 max-w-[680px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/15 bg-[#001233]/75 px-4 py-1.5 backdrop-blur-md">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-200">
                {countdown.label}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-3 sm:gap-4">
              {countdown.units.map((unit) => (
                <div
                  key={unit.label}
                  className="card-spotlight-hover card-spotlight-soft rounded-2xl px-3 py-4 sm:px-5 sm:py-6"
                >
                  <p className="stat-cobalt-glow font-mono text-2xl font-bold tabular-nums text-white sm:text-4xl">
                    {unit.value}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#7E98B8] sm:text-[11px]">
                    {unit.label}
                  </p>
                </div>
              ))}
            </div>

            <a
              href="#about"
              aria-label="Scroll down"
              className="mx-auto mt-10 flex h-11 w-11 items-center justify-center text-blue-100/90 transition-colors hover:text-white"
            >
              <ChevronDown className="animate-scroll-cue h-5 w-5" />
            </a>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
