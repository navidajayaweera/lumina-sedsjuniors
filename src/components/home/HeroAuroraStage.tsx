"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { FadeIn } from "@/components/motion/MotionPrimitives";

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

export function HeroAuroraStage() {
  const [now, setNow] = useState<Date | null>(null);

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

      <div className="relative mx-auto max-w-[1200px] px-4 text-center sm:px-6">
        {/* Official Lumina '26 Logo + Hero Title */}
        <FadeIn delay={0.04} yOffset={14}>
          <h1 className="mx-auto mt-2 max-w-4xl text-center">
            <span className="sr-only">LUMINA &apos;26 — </span>
            <img
              src="/logos/lumina-logo.png"
              alt="LUMINA '26"
              className="mx-auto h-auto w-[300px] max-w-[88vw] object-contain drop-shadow-[0_0_32px_rgba(4,102,200,0.45)] sm:w-[480px] lg:w-[620px]"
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
              <span className="h-1.5 w-1.5 rounded-full bg-[#0466C8] shadow-[0_0_10px_rgba(96,165,250,0.95)]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-200">
                Next Phase · Submissions Open December 14, 2026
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
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
