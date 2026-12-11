"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Award, CheckCircle2, Telescope, UploadCloud } from "lucide-react";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";

const PROCESS_STEPS = [
  {
    id: "capture",
    index: "01",
    label: "Capture & Process",
    icon: Telescope,
    heading: "Authentic Night-Sky Acquisition",
    description:
      "Capture original celestial imagery in 2026 using your own mobile phone, DSLR/mirrorless camera, or astronomy camera.",
    tags: [
      "Jan 1 – Dec 31, 2026 capture window",
      "Stacking & same-location composites allowed",
      "Zero AI generation or remote observatory data",
    ],
    specHeading: "Acquisition Essentials",
    specBadge: "STAGE 01",
    specs: [
      { label: "Capture Window", value: "January 1 – December 31, 2026" },
      { label: "Accepted Gear", value: "Mobile phones, DSLR/mirrorless, astronomy cameras" },
      { label: "Strictly Prohibited", value: "AI generation/upscaling, sky replacements, watermarks" },
    ],
  },
  {
    id: "submit",
    index: "02",
    label: "Submit & Verify",
    icon: UploadCloud,
    heading: "Portal Intake & Raw Proof",
    description:
      "Upload your final sRGB JPEG through the official web portal with acquisition metadata and a Google Drive verification link.",
    tags: [
      "Min Full HD (1920 × 1080) · Max 4 MB JPG/JPEG",
      "Equipment, settings & processing workflow",
      "Google Drive link with unedited RAW or subframes",
    ],
    specHeading: "Submission Specifications",
    specBadge: "STAGE 02",
    specs: [
      { label: "Portal Window", value: "December 14 – December 31, 2026 (11:59 PM SLST)" },
      { label: "File Format", value: ".jpg / .jpeg · sRGB · min Full HD · max 4 MB" },
      { label: "Entry Limits", value: "Max 5 Young · Max 3/category Open (12 total)" },
    ],
  },
  {
    id: "judge",
    index: "03",
    label: "Judging & Awards",
    icon: Award,
    heading: "Panel Review & National Awards",
    description:
      "An independent judging panel evaluates verified entries across technical execution, processing, composition, and astronomical value.",
    tags: [
      "Submission review & finalization (Jan 1st week)",
      "Most Popular public voting (Jan 4 – 8, 2027)",
      "Track, category & special awards announced",
    ],
    specHeading: "Evaluation & Results Schedule",
    specBadge: "STAGE 03",
    specs: [
      { label: "Judging Period", value: "January 1st – 2nd Week, 2027" },
      { label: "Most Popular Voting", value: "January 4 – 8, 2027 (SEDS Juniors Social Media)" },
      { label: "Results Released", value: "January 3rd Week, 2027" },
    ],
  },
] as const;

export function ProcessSpotlight() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = PROCESS_STEPS[activeIdx];

  return (
    <section className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6">
      <FadeIn className="text-center">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
          <span className="text-[#7E98B8]">From</span> Night-Sky Capture{" "}
          <span className="text-[#7E98B8]">to</span> National Recognition
        </h2>
      </FadeIn>

      {/* 3-Node Cobalt Spotlight Stepper */}
      <div className="relative mx-auto mt-12 max-w-[820px]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-200/20 to-transparent"
        />

        <div className="grid grid-cols-3 gap-2">
          {PROCESS_STEPS.map((step, idx) => {
            const active = idx === activeIdx;
            const Icon = step.icon;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="group relative flex flex-col items-center pb-5 pt-3 text-center focus:outline-none"
              >
                {active && (
                  <motion.div
                    layoutId="process-spotlight-glow"
                    transition={{ duration: 0.36, ease: FLUID_EASE }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-4 bottom-0 h-28 rounded-t-full blur-2xl"
                    style={{
                      background:
                        "radial-gradient(ellipse at 50% 100%, rgba(4, 102, 200, 0.65) 0%, rgba(2, 62, 125, 0.28) 52%, transparent 80%)",
                    }}
                  />
                )}

                <span
                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300 ${
                    active
                      ? "border-blue-300/65 bg-[#0466C8]/35 text-white shadow-[0_0_24px_rgba(4,102,200,0.8)]"
                      : "border-blue-200/15 bg-[#001845] text-[#7E98B8] group-hover:border-blue-300/35 group-hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <span
                  className={`relative z-10 mt-3 text-xs font-medium transition-colors sm:text-sm ${
                    active
                      ? "text-white"
                      : "text-[#7E98B8] group-hover:text-blue-100"
                  }`}
                >
                  {step.label}
                </span>

                {active && (
                  <motion.span
                    layoutId="process-active-underline"
                    transition={{ duration: 0.32, ease: FLUID_EASE }}
                    className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-blue-200 to-transparent shadow-[0_0_16px_rgba(96,165,250,0.95)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Connected Midnight-Navy Competition Briefing Split-Pane */}
      <FadeIn delay={0.08} className="mt-8">
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/15 bg-[#001233]/95">

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: FLUID_EASE }}
              className="relative grid divide-y divide-blue-200/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
            >
              {/* Left Explanation & Checklist */}
              <div className="flex flex-col justify-between p-7 sm:p-9 lg:col-span-5">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-300">
                    Stage {current.index}
                  </span>
                  <h3 className="mt-2.5 text-xl font-semibold tracking-tight text-white">
                    {current.heading}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#9FB5D1]">
                    {current.description}
                  </p>
                </div>

                <div className="mt-7 space-y-2.5">
                  {current.tags.map((tag) => (
                    <div
                      key={tag}
                      className="flex items-center gap-2.5 rounded-xl border border-blue-200/10 bg-[#001845]/75 px-3.5 py-2 text-xs text-blue-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2B85E4]" />
                      <span>{tag}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Authentic Competition Specification Sheet */}
              <div className="flex flex-col justify-between bg-[#001845]/55 p-7 sm:p-9 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-blue-200/10 pb-3 text-xs">
                  <span className="font-semibold text-white">
                    {current.specHeading}
                  </span>
                  <span className="font-mono text-[11px] text-blue-300/90">
                    {current.specBadge}
                  </span>
                </div>

                <dl className="mt-5 space-y-3.5">
                  {current.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="card-spotlight-hover card-spotlight-soft rounded-2xl px-4 py-3.5"
                    >
                      <dt className="font-mono text-[11px] uppercase tracking-wider text-[#8FA8C8]">
                        {spec.label}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-blue-50">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-6 flex items-center justify-between border-t border-blue-200/10 pt-4 text-xs">
                  <span className="text-[#7E98B8]">
                    Verified by the SEDS Juniors Judging Panel
                  </span>
                  <Link
                    href="/rules"
                    className="font-medium text-blue-300 transition-colors hover:text-white"
                  >
                    Read Full Rules →
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </FadeIn>
    </section>
  );
}
