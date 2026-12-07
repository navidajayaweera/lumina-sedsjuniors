"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  MessageCircle,
  Phone,
} from "lucide-react";
import {
  OFFICIAL_EMAIL,
  ORGANIZING_COMMITTEE,
  SOCIAL_CHANNELS,
  WHATSAPP_COMMUNITY_URL,
} from "@/lib/competition/constants";
import { useLumina } from "@/lib/data/store";

export function Footer() {
  const { setDrawerOpen } = useLumina();
  const leads = ORGANIZING_COMMITTEE.filter((m) => !m.isPlaceholder);

  return (
    <footer className="relative mt-20 overflow-hidden bg-[#020817]">
      {/* Seamless Full-Width Ambient Cobalt Horizon Glow (No Boxy Clipping) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 65% at 50% 115%, rgba(4, 102, 200, 0.42) 0%, rgba(2, 62, 125, 0.20) 45%, transparent 76%)",
        }}
      />
      <div
        aria-hidden="true"
        className="noise-overlay pointer-events-none absolute inset-0 opacity-[0.035] mix-blend-overlay"
      />

      <div className="relative mx-auto max-w-[1160px] px-4 pb-8 pt-12 sm:px-6 sm:pt-14">
        {/* Top Row: Official Lumina '26 Lockup + Primary Conversion Actions */}
        <div className="flex flex-col justify-between gap-6 border-b border-blue-200/10 pb-10 lg:flex-row lg:items-center">
          <div>
            <Link href="/" className="inline-block">
              <img
                src="/logos/lumina-logo.png"
                alt="Lumina '26"
                className="h-10 w-auto object-contain sm:h-11"
              />
            </Link>
            <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#9FB5D1] sm:text-sm">
              Astrophotographer of the Year Sri Lanka 2026 — nationwide virtual
              astrophotography competition &amp; Zoom webinar series.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/submit"
              className="cta-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold sm:text-sm"
            >
              Submit Photograph
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noreferrer"
              className="glass-interactive inline-flex items-center gap-2 rounded-full border-emerald-400/25 px-5 py-2.5 text-xs font-medium text-white hover:border-emerald-300/50 sm:text-sm"
            >
              <MessageCircle className="h-4 w-4 text-emerald-400" />
              WhatsApp Community
            </a>
          </div>
        </div>

        {/* Main Unified Directory Grid */}
        <div className="grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Organized by SEDS Juniors + Social Channels */}
          <div className="lg:col-span-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7E98B8]">
              Organized by
            </p>
            <div className="mt-3">
              <img
                src="/logos/seds-juniors-logo.png"
                alt="SEDS Juniors by SEDS Sri Lanka"
                className="h-12 w-auto object-contain"
              />
            </div>
            <p className="mt-3 text-xs text-[#7E98B8]">
              SEDS Juniors Sri Lanka ·{" "}
              <span className="font-mono text-blue-300">#FUTUREPIONEERS</span>
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {SOCIAL_CHANNELS.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200/15 bg-[#001845]/65 px-3 py-1.5 text-[11px] text-blue-200 transition-colors hover:border-blue-300/45 hover:bg-[#023E7D]/65 hover:text-white"
                >
                  {social.name}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Navigate
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#9FB5D1]">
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
                  Rules &amp; Rubric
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
                  Team &amp; Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Competition Portal */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Competition Portal
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#9FB5D1]">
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
                  Track My Entries
                </button>
              </li>
              <li>
                <Link
                  href="/overview#webinars"
                  className="transition-colors hover:text-white"
                >
                  Zoom Webinars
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

          {/* Committee Desk */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Committee Desk
            </h3>
            <ul className="mt-4 space-y-3 text-xs text-[#9FB5D1]">
              {leads.map((lead) => (
                <li key={lead.id}>
                  <p className="font-medium text-white">{lead.name}</p>
                  <a
                    href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                    className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-blue-300 hover:text-white"
                  >
                    <Phone className="h-3 w-3" />
                    {lead.phone}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${OFFICIAL_EMAIL}`}
                  className="inline-flex items-center gap-1.5 text-blue-200 hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {OFFICIAL_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Slim Bottom Legal & Capture Window Bar (No Oversized Bottom Logo) */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-blue-200/10 pt-6 text-[11px] text-[#7E98B8] sm:flex-row">
          <p>© 2026 SEDS Juniors Sri Lanka. All rights reserved.</p>
          <p className="font-mono tabular-nums text-blue-200/85">
            Capture Window: Jan 1 – Dec 28, 2026
          </p>
        </div>
      </div>
    </footer>
  );
}
