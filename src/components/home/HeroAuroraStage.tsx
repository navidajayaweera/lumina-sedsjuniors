"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { FadeIn } from "@/components/motion/MotionPrimitives";
import { WHATSAPP_COMMUNITY_URL } from "@/lib/competition/constants";
import type { GallerySubmission } from "@/lib/data/mockData";

interface HeroAuroraStageProps {
  showcase: GallerySubmission[];
  onSelectEntry: (entry: GallerySubmission) => void;
}

export function HeroAuroraStage({
  showcase,
  onSelectEntry,
}: HeroAuroraStageProps) {
  return (
    <section className="relative -mt-20 overflow-hidden pb-14 pt-28 sm:-mt-24 sm:pt-36">
      {/* Full-bleed Nocturnal Cobalt-Sapphire Aurora Sky-Wash (Poster Theme) */}
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[720px]"
      />

      {/* Subtle Diagonal Meteor Streak Echoing Official LUMINA '26 Poster */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[12%] top-[10%] hidden h-px w-[340px] -rotate-[32deg] opacity-45 md:block"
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
            <span className="mt-4 block text-xl font-semibold tracking-[-0.02em] text-blue-50/95 sm:text-3xl lg:text-[36px]">
              Astrophotographer of the Year Sri Lanka 2026
            </span>
          </h1>
        </FadeIn>

        {/* Concise Subtitle */}
        <FadeIn delay={0.12} yOffset={14}>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-blue-100/80 sm:text-base">
            Nationwide virtual astrophotography competition &amp; Zoom webinar
            series by{" "}
            <span className="font-medium text-white">
              SEDS Juniors Sri Lanka
            </span>
            . Capture window: January 1 – December 28, 2026.
          </p>
        </FadeIn>

        {/* Primary & Community CTAs */}
        <FadeIn delay={0.18} yOffset={14}>
          <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <Link
              href="/submit"
              className="cta-primary inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold"
            >
              Submit Photograph
              <ArrowRight className="h-4 w-4" />
            </Link>

            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2.5 rounded-full border border-blue-200/20 bg-[#001233]/70 px-7 py-3.5 text-sm font-medium text-slate-100 backdrop-blur-xl transition-all hover:border-emerald-400/50 hover:bg-[#001845]/85"
            >
              <MessageCircle className="h-4 w-4 text-emerald-400" />
              Join WhatsApp Community
            </a>
          </div>
        </FadeIn>

        {/* Clean Verified Exhibition Strip (Zero Fake App Chrome / Zero SaaS Clutter) */}
        <FadeIn delay={0.24} yOffset={18}>
          <div className="mt-16 text-left">
            <div className="mb-4 flex items-end justify-between gap-4 px-1">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-300">
                  Verified Exhibition Preview
                </p>
                <p className="mt-0.5 text-xs text-[#9FB5D1]">
                  Select any frame for zero-tint darkroom inspection &amp; EXIF
                  telemetry.
                </p>
              </div>
              <Link
                href="/gallery"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-200 transition-colors hover:text-white"
              >
                Full Gallery
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {showcase.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="glass-interactive group block w-full overflow-hidden rounded-3xl p-2 text-left"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#020611]">
                    <img
                      src={entry.imageUrl}
                      alt={entry.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="px-2.5 pb-2 pt-3">
                    <p className="truncate text-xs font-semibold text-white group-hover:text-blue-200">
                      {entry.title}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#7E98B8]">
                      <span className="truncate">{entry.photographerName}</span>
                      <span className="shrink-0 font-mono text-[10px] text-blue-300">
                        {entry.iso}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
