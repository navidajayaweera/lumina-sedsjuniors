"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { FadeIn } from "@/components/motion/MotionPrimitives";
import { LuminaLogoGlow } from "@/components/home/LuminaLogoGlow";

const SUBMISSIONS_OPEN_ISO = "2026-12-14T00:00:00+05:30";

function getTimeRemaining(now: Date) {
  const diff = Math.max(0, Date.parse(SUBMISSIONS_OPEN_ISO) - now.getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    { label: "Days", value: String(days).padStart(2, "0") },
    { label: "Hours", value: String(hours).padStart(2, "0") },
    { label: "Minutes", value: String(minutes).padStart(2, "0") },
    { label: "Seconds", value: String(seconds).padStart(2, "0") },
  ];
}

// Deterministic starfield (seeded so SSR and client markup match)
const STARS = (() => {
  let seed = 26;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: 130 }, () => ({
    x: rand() * 100,
    y: rand() * 82,
    size: 0.8 + rand() * 1.9,
    opacity: 0.25 + rand() * 0.65,
    duration: 2.5 + rand() * 4.5,
    delay: rand() * 5,
  }));
})();

export function HeroAuroraStage() {
  const [now, setNow] = useState<Date | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const units = now
    ? getTimeRemaining(now)
    : [
      { label: "Days", value: "--" },
      { label: "Hours", value: "--" },
      { label: "Minutes", value: "--" },
      { label: "Seconds", value: "--" },
    ];

  return (
    <section
      className="relative -mt-20 overflow-hidden pb-16 pt-40 sm:-mt-24 sm:pt-52"
    >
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
        {/* Layer 0: Starfield + Milky Way nebula wash (fills the empty sky) */}
        <div className="absolute inset-0 z-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 26% at 24% 24%, rgba(96,165,250,0.20) 0%, transparent 70%), radial-gradient(ellipse 50% 22% at 62% 40%, rgba(56,120,220,0.16) 0%, transparent 72%), radial-gradient(ellipse 70% 18% at 40% 12%, rgba(147,197,253,0.10) 0%, transparent 75%)",
            }}
          />
          {STARS.map((s, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-white"
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: s.size,
                height: s.size,
                opacity: s.opacity,
                boxShadow: s.size > 1.9 ? "0 0 6px rgba(191,219,254,0.9)" : undefined,
                animation: reducedMotion
                  ? undefined
                  : `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
              }}
            />
          ))}
          <style>{`@keyframes twinkle{0%,100%{opacity:.2;transform:scale(.8)}50%{opacity:1;transform:scale(1.25)}}`}</style>
        </div>

        {/* Moon: clean cut-out disc with layered glow that bleeds into the sky */}
        <div className="absolute right-[6%] top-[9%] z-[1] select-none sm:right-[7%] sm:top-[11%] lg:right-[8%] lg:top-[10%]">
          <div
            className="absolute left-1/2 top-1/2 h-[320%] w-[320%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(219,234,254,0.40) 0%, rgba(147,197,253,0.26) 18%, rgba(59,130,246,0.16) 36%, rgba(4,102,200,0.07) 54%, transparent 70%)",
            }}
          />
          <div className="relative aspect-square w-[84px] overflow-hidden rounded-full shadow-[0_0_24px_6px_rgba(219,234,254,0.55),0_0_80px_26px_rgba(96,165,250,0.40),0_0_180px_70px_rgba(37,99,235,0.28)] sm:w-[120px] md:w-[150px] lg:w-[13vw] lg:max-w-[220px]">
            {/* Over-scaled so the soft dark limb of the cut-out is cropped away */}
            <img
              src="/hero/moon-clean.webp"
              alt=""
              draggable={false}
              className="h-full w-full scale-[1.1] object-cover brightness-110"
            />
          </div>
        </div>

        {/* Atmospheric haze behind the ridge */}
        <div
          className="absolute inset-x-0 bottom-[6%] z-[2] h-[300px] blur-[54px] sm:h-[380px] lg:h-[440px]"
          style={{
            background:
              "radial-gradient(ellipse 56% 52% at 76% 52%, rgba(147,197,253,0.22) 0%, rgba(4,102,200,0.14) 44%, transparent 76%), radial-gradient(ellipse 52% 48% at 22% 70%, rgba(3,83,164,0.26) 0%, transparent 78%)",
          }}
        />

        {/* Continuous ridge: mirrored copy on the left + main copy on the right overlap with no gap */}
        <img
          src="/hero/mountain.webp"
          alt=""
          draggable={false}
          className="absolute bottom-0 left-[-8%] z-[3] h-auto w-[100%] -scale-x-100 select-none opacity-80 brightness-[0.75] sm:left-0 sm:w-[78%] lg:w-[62%]"
        />
        <img
          src="/hero/mountain.webp"
          alt=""
          draggable={false}
          className="absolute bottom-0 right-[-10%] z-[4] h-auto w-[115%] select-none opacity-90 contrast-[1.05] sm:right-0 sm:w-[88%] lg:w-[74%]"
        />

        {/* Atmospheric valley haze between the background mountains and foreground ridge */}
        <div
          className="absolute inset-x-0 bottom-[2%] z-[5] h-[140px] blur-[44px] sm:h-[180px] lg:h-[220px]"
          style={{
            background:
              "radial-gradient(ellipse 85% 65% at 45% 85%, rgba(147,197,253,0.20) 0%, rgba(59,130,246,0.14) 45%, transparent 78%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 z-[5] h-[170px] blur-[48px] sm:h-[220px] lg:h-[260px]"
          style={{
            background:
              "linear-gradient(to top, rgba(2,62,125,0.24) 0%, rgba(4,102,200,0.14) 45%, transparent 100%)",
          }}
        />

        {/* Photographer sits on the same baseline as the ridge, rock extending to left edge */}
        <div className="absolute bottom-[5%] left-0 z-[6] w-[80vw] max-w-[410px] select-none sm:bottom-[6%] sm:w-[55vw] sm:max-w-[660px] lg:bottom-[7%] lg:w-[46vw] lg:max-w-[860px]">
          {/* Soft hazy glow anchored directly behind the photographer silhouette for clear separation */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[53%] top-[36%] z-0 h-[82%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[32px] sm:blur-[44px] lg:blur-[52px]"
            style={{
              background:
                "radial-gradient(ellipse 65% 60% at 50% 50%, rgba(186,230,253,0.34) 0%, rgba(125,211,252,0.20) 40%, rgba(59,130,246,0.10) 65%, transparent 82%)",
            }}
          />
          <img
            src="/hero/photographer.webp"
            alt=""
            draggable={false}
            className="relative z-10 h-auto w-full"
          />
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 text-center sm:px-6">
        {/* Official Lumina '26 Logo + Hero Title */}
        <FadeIn delay={0.04} yOffset={14}>
          <h1 className="mx-auto mt-2 max-w-4xl text-center">
            <span className="sr-only">LUMINA &apos;26 — </span>
            <LuminaLogoGlow
              src="/logos/lumina-logo.png"
              alt="LUMINA '26"
              className="mx-auto w-[300px] max-w-[88vw] sm:w-[480px] lg:w-[620px]"
              imgClassName="object-contain drop-shadow-[0_0_32px_rgba(4,102,200,0.45)]"
            />
          </h1>
        </FadeIn>

        {/* Concise Subtitle + SEDS Juniors Logo */}
        <FadeIn delay={0.12} yOffset={14}>
          <div className="mx-auto mt-6 flex flex-col items-center gap-3">
            <p className="max-w-xl text-sm leading-relaxed text-blue-100/80 sm:text-base">
              Premiere island-wide astrophotography competition by
            </p>
            <img
              src="/logos/seds-juniors-logo.png"
              alt="SEDS Juniors Sri Lanka"
              className="h-10 w-auto object-contain opacity-95 sm:h-12"
            />
          </div>
        </FadeIn>

        {/* Primary & Secondary CTAs */}
        <FadeIn delay={0.18} yOffset={14}>
          <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <Link
              href="/overview"
              className="cta-primary inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold"
            >
              Competition Overview
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/rules"
              className="glass-interactive inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-medium text-slate-100"
            >
              <BookOpen className="h-4 w-4 text-blue-300" />
              Rules &amp; Regulations
            </Link>
          </div>
        </FadeIn>

        {/* Next Phase Countdown: Submissions Open December 14, 2026 */}
        <FadeIn delay={0.24} yOffset={18}>
          <div className="mx-auto mt-20 max-w-[680px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/15 bg-[#001233]/75 px-4 py-1.5 backdrop-blur-md">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-200">
                Submissions Opening in
              </span>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-3 sm:gap-4">
              {units.map((unit) => (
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
              className="mx-auto mt-10 flex h-11 w-11 items-center justify-center text-blue-100/90 transition hover:text-white"
            >
              <ChevronDown className="h-5 w-5 animate-bounce" />
            </a>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
