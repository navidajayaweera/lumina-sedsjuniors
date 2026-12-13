"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import {
  OFFICIAL_EMAIL,
  ORGANIZING_COMMITTEE,
  SOCIAL_LINKS,
} from "@/lib/competition/constants";
import { useLumina } from "@/lib/data/store";

function SocialIcon({ id }: { id: (typeof SOCIAL_LINKS)[number]["id"] }) {
  switch (id) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3v6z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
          <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
        </svg>
      );
  }
}

export function Footer() {
  const { setDrawerOpen } = useLumina();

  return (
    <footer className="relative mt-14 overflow-hidden bg-[#020817] sm:mt-20">
      {/* Seamless Full-Width Ambient Cobalt Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 65% at 50% 115%, rgba(4, 102, 200, 0.42) 0%, rgba(2, 62, 125, 0.20) 45%, transparent 76%)",
        }}
      />

      <div className="relative mx-auto max-w-[1160px] px-4 pb-6 pt-8 sm:px-6 sm:pb-8 sm:pt-14">
        {/* Top Row: Official Lumina '26 Lockup + Primary Conversion Actions */}
        <div className="flex flex-col justify-between gap-4 border-b border-blue-200/10 pb-6 sm:gap-6 sm:pb-10 lg:flex-row lg:items-center">
          <div>
            <Link href="/" className="inline-block">
              <img
                src="/logos/lumina-logo.webp"
                alt="Lumina '26"
                width={156}
                height={44}
                loading="lazy"
                decoding="async"
                className="h-9 w-auto object-contain sm:h-11"
              />
            </Link>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#9FB5D1] sm:mt-2.5 sm:text-sm">
              Premiere astrophotography competition by SEDS Juniors Sri Lanka.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link
              href="/submit"
              className="cta-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold sm:px-6 sm:py-2.5 sm:text-sm"
            >
              Submit Photograph
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={`mailto:${OFFICIAL_EMAIL}`}
              className="glass-interactive inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white sm:px-5 sm:py-2.5 sm:text-sm"
            >
              <Mail className="h-4 w-4 text-blue-300" />
              {OFFICIAL_EMAIL}
            </a>
          </div>
        </div>

        {/* Main Unified Directory Grid: 2x2 compact rows on mobile, 12-col on desktop */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 py-6 sm:gap-10 sm:py-10 lg:grid-cols-12">
          {/* Organized by SEDS Juniors */}
          <div className="min-w-0 lg:col-span-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7E98B8]">
              Organized by
            </p>
            <div className="mt-2 sm:mt-3">
              <img
                src="/logos/seds-juniors-logo.webp"
                alt="SEDS Juniors by SEDS Sri Lanka"
                width={104}
                height={48}
                loading="lazy"
                decoding="async"
                className="h-9 w-auto object-contain sm:h-12"
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#7E98B8] sm:mt-3 sm:text-xs">
              SEDS Juniors Sri Lanka
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`SEDS Juniors Sri Lanka on ${social.label}`}
                  title={social.label}
                  className="glass-interactive inline-flex h-7 w-7 items-center justify-center rounded-full text-[#9FB5D1] transition-colors hover:text-white"
                >
                  <SocialIcon id={social.id} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="min-w-0 lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-white sm:text-xs">
              Navigate
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#9FB5D1] sm:mt-4 sm:space-y-2.5">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/overview"
                  className="transition-colors hover:text-white"
                >
                  Overview
                </Link>
              </li>
              <li>
                <Link
                  href="/rules"
                  className="transition-colors hover:text-white"
                >
                  Rules
                </Link>
              </li>
              <li>
                <Link
                  href="/gallery"
                  className="transition-colors hover:text-white"
                >
                  Gallery
                </Link>
              </li>
              <li>
                <Link
                  href="/team"
                  className="transition-colors hover:text-white"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Competition Portal */}
          <div className="min-w-0 lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-white sm:text-xs">
              Competition Portal
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#9FB5D1] sm:mt-4 sm:space-y-2.5">
              <li>
                <Link
                  href="/submit"
                  className="transition-colors hover:text-white"
                >
                  Submission Portal
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="transition-colors hover:text-white"
                >
                  My Entries
                </button>
              </li>
              <li>
                <Link
                  href="/overview#tracks"
                  className="transition-colors hover:text-white"
                >
                  Tracks &amp; Awards
                </Link>
              </li>
              <li>
                <Link
                  href="/overview#timeline"
                  className="transition-colors hover:text-white"
                >
                  Timeline
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="transition-colors hover:text-white"
                >
                  Committee Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Contacts */}
          <div className="min-w-0 lg:col-span-3">
            <ul className="space-y-2.5 text-xs text-[#9FB5D1] sm:space-y-3">
              {ORGANIZING_COMMITTEE.map((lead) => (
                <li key={lead.id} className="min-w-0">
                  <p className="font-medium text-white">{lead.name}</p>
                  <p className="text-[10px] text-[#7E98B8] sm:text-[11px]">{lead.role}</p>
                  <a
                    href={`mailto:${lead.email}`}
                    className="mt-0.5 inline-flex max-w-full items-center gap-1 text-[10px] text-blue-300 hover:text-white sm:gap-1.5 sm:text-[11px]"
                  >
                    <Mail className="h-3 w-3 shrink-0" />
                    <span className="truncate">{lead.email}</span>
                  </a>
                </li>
              ))}
              <li className="min-w-0">
                <a
                  href={`mailto:${OFFICIAL_EMAIL}`}
                  className="inline-flex max-w-full items-center gap-1 text-[11px] text-blue-200 hover:text-white sm:gap-1.5 sm:text-xs"
                >
                  <Mail className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                  <span className="truncate">{OFFICIAL_EMAIL}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Credit Bar */}
        <div className="flex flex-col items-center justify-between gap-1.5 border-t border-blue-200/10 pt-5 text-[11px] text-[#7E98B8] sm:flex-row sm:gap-2 sm:pt-6">
          <p>© 2026 SEDS Juniors Sri Lanka. All rights reserved.</p>
          <p>
            Designed and developed by{" "}
            <a
              href="https://navida.design"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              navida.design
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
