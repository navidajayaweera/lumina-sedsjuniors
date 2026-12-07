"use client";

import React from "react";
import { Mail, Phone, MessageCircle, ArrowUpRight } from "lucide-react";
import {
  OFFICIAL_EMAIL,
  ORGANIZING_COMMITTEE,
  SOCIAL_CHANNELS,
  WHATSAPP_COMMUNITY_URL,
} from "@/lib/competition/constants";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";

function initials(name: string): string {
  const parts = name.replace(/—/g, "").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function TeamPage() {
  return (
    <div className="pb-12">
      {/* Subtle Top Cobalt Page Wash */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-10 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
        />
        <FadeIn className="relative mx-auto max-w-[820px] text-center">
          <span className="kicker-pill">Organizing Committee</span>
          <h1 className="mt-5 text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Team &amp;{" "}
            <span className="text-[#7E98B8]">Contact</span>
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#9FB5D1] sm:text-base">
            Direct contacts for submission inquiries, webinar access, and SEDS
            Juniors Sri Lanka community channels.
          </p>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[1040px] px-4 sm:px-6">
        {/* Organizing Committee Grid */}
        <StaggerGroup className="grid gap-5 sm:grid-cols-2">
          {ORGANIZING_COMMITTEE.map((member, idx) => (
            <StaggerItem key={member.id}>
              <div
                className={`flex h-full flex-col justify-between rounded-3xl p-7 ${
                  idx < 2 ? "card-spotlight" : "glass"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="icon-glass flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-mono text-sm font-semibold text-blue-100">
                    {initials(member.name)}
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      {member.name}
                    </h2>
                    <p className="text-xs text-blue-200">{member.role}</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-white/10 pt-5">
                  {!member.isPlaceholder ? (
                    <a
                      href={`tel:${member.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 font-mono text-xs text-white transition-colors hover:border-blue-300/50"
                    >
                      <Phone className="h-3.5 w-3.5 text-blue-300" />
                      {member.phone}
                    </a>
                  ) : (
                    <span className="rounded-full border border-blue-200/15 bg-[#001845]/70 px-3.5 py-1.5 text-xs text-[#7E98B8]">
                      Via official email
                    </span>
                  )}

                  <a
                    href={`mailto:${member.email}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#002855]/55 px-3.5 py-1.5 text-xs text-slate-200 transition-colors hover:border-blue-300/45 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 text-blue-300" />
                    {member.email}
                  </a>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* WhatsApp Community + Direct Email */}
        <FadeIn className="mt-8 grid gap-5 sm:grid-cols-2">
          <a
            href={WHATSAPP_COMMUNITY_URL}
            target="_blank"
            rel="noreferrer"
            className="glass-interactive group flex items-center justify-between rounded-3xl border-emerald-400/25 p-7 hover:border-emerald-300/50"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/15 text-emerald-400">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  WhatsApp Community
                </p>
                <p className="text-xs text-[#9FB5D1]">
                  Zoom links, alerts &amp; peer support
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#7E98B8] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-300" />
          </a>

          <a
            href={`mailto:${OFFICIAL_EMAIL}`}
            className="glass-interactive group flex items-center justify-between rounded-3xl p-7"
          >
            <div className="flex items-center gap-4">
              <div className="icon-glass flex h-11 w-11 items-center justify-center rounded-2xl text-blue-200">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Official Email
                </p>
                <p className="font-mono text-xs text-[#9FB5D1]">
                  {OFFICIAL_EMAIL}
                </p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#7E98B8] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-200" />
          </a>
        </FadeIn>

        {/* Social Links */}
        <FadeIn className="mt-8">
          <div className="overflow-hidden rounded-2xl border border-blue-200/15 bg-[#001233]">
            <div className="grid grid-cols-2 divide-y divide-blue-200/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {SOCIAL_CHANNELS.map((channel) => (
                <a
                  key={channel.name}
                  href={channel.href}
                  target="_blank"
                  rel="noreferrer"
                  className="beam-cell flex items-center justify-between px-5 py-4 text-xs"
                >
                  <span className="font-medium text-white">{channel.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-blue-300" />
                </a>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
