"use client";

import React from "react";
import { Mail, Phone, ArrowUpRight } from "lucide-react";
import {
  OFFICIAL_EMAIL,
  ORGANIZING_COMMITTEE,
} from "@/lib/competition/constants";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";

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
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Committee{" "}
            <span className="text-[#7E98B8]">&amp; Contact</span>
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#9FB5D1] sm:text-base">
            For inquiries regarding submission procedures, technical issues, or
            webinar schedules, contact the Lumina &apos;26 Organizing Committee.
          </p>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[980px] px-4 sm:px-6">
        {/* Official Organizing Committee Leads from overview.md */}
        <StaggerGroup className="grid gap-5 sm:grid-cols-2">
          {ORGANIZING_COMMITTEE.map((member) => (
            <StaggerItem key={member.id}>
              <div className="card-spotlight-hover card-spotlight-soft flex h-full flex-col justify-between rounded-3xl p-7">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blue-300/90">
                    {member.role}
                  </p>
                  <h2 className="mt-2 text-lg font-semibold text-white">
                    {member.name}
                  </h2>
                </div>

                <div className="mt-6 divide-y divide-blue-200/10 border-t border-blue-200/10">
                  <a
                    href={`tel:${member.phone.replace(/\s+/g, "")}`}
                    className="group/row flex items-center justify-between py-3 font-mono text-xs text-slate-200 transition-colors hover:text-white"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Phone className="h-3.5 w-3.5 text-blue-300/90" />
                      {member.phone}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#647D9E] transition-transform group-hover/row:-translate-y-0.5 group-hover/row:translate-x-0.5 group-hover/row:text-blue-200" />
                  </a>

                  <a
                    href={`mailto:${member.email}`}
                    className="group/row flex items-center justify-between py-3 text-xs text-[#9FB5D1] transition-colors hover:text-white"
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-blue-300/90" />
                      <span className="truncate">{member.email}</span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#647D9E] transition-transform group-hover/row:-translate-y-0.5 group-hover/row:translate-x-0.5 group-hover/row:text-blue-200" />
                  </a>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* Official Email Card */}
        <FadeIn className="mt-6">
          <a
            href={`mailto:${OFFICIAL_EMAIL}`}
            className="card-spotlight-hover card-spotlight-soft group flex items-center justify-between rounded-3xl p-7"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blue-300/90">
                Official Inquiries
              </p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-white sm:text-base">
                {OFFICIAL_EMAIL}
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#647D9E] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-200" />
          </a>
        </FadeIn>
      </div>
    </div>
  );
}
