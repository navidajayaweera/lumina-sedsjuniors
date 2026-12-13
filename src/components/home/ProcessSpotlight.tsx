"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Calendar,
  Camera,
  Clock,
  FileImage,
  Heart,
  Layers,
  Smartphone,
  Sparkles,
  Telescope,
  UploadCloud,
} from "lucide-react";
import {
  FadeIn,
  INDICATOR_TRANSITION,
  PANEL_TRANSITION,
} from "@/components/motion/MotionPrimitives";

const PROCESS_STEPS = [
  {
    id: "capture",
    label: "Capture & Process",
    icon: Telescope,
    items: [
      {
        icon: Calendar,
        title: "Capture Window",
        text: "You can submit any night-sky photograph taken between January 1 – December 31, 2026.",
      },
      {
        icon: Camera,
        title: "Your Own Data",
        text: "The photograph must be made from data that you captured yourself.",
      },
      {
        icon: Smartphone,
        title: "Any Personal Device",
        text: "Use a mobile phone, camera, or any personal setup — no remote imaging or public data.",
      },
    ],
  },
  {
    id: "submit",
    label: "Submit & Verify",
    icon: UploadCloud,
    items: [
      {
        icon: Clock,
        title: "Submission Period",
        text: "December 14 – December 31, 2026 (11:59 PM GMT+5:30).",
      },
      {
        icon: FileImage,
        title: "File Format",
        text: ".jpg or .jpeg format in Full HD.",
      },
      {
        icon: Layers,
        title: "Entry Limits",
        text: "Young Competition: up to 5 entries. Open Competition: up to 3 entries per category across all 4 categories (12 total).",
      },
    ],
  },
  {
    id: "judge",
    label: "Judging & Awards",
    icon: Award,
    items: [
      {
        icon: Award,
        title: "Judging Period",
        text: "January 1st – 2nd week, 2027. The best photographs are chosen by an independent panel of experienced astrophotographers.",
      },
      {
        icon: Heart,
        title: "Most Popular Voting",
        text: "January 4 – January 8, 2027 through SEDS Juniors social media.",
      },
      {
        icon: Sparkles,
        title: "Results Released",
        text: "Winners and special awards are announced in the 3rd week of January 2027.",
      },
    ],
  },
] as const;

export function ProcessSpotlight() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = PROCESS_STEPS[activeIdx];

  return (
    <section className="mx-auto max-w-[1160px] px-4 py-20 sm:px-6">
      <FadeIn className="text-center">
        <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
          Get Recognized{" "}
          <span className="text-[#7E98B8]">for Your Everyday</span> Night-Sky
          Photos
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
                    transition={INDICATOR_TRANSITION}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-6 bottom-0 h-28 rounded-t-full"
                    style={{
                      background:
                        "radial-gradient(ellipse 68% 85% at 50% 100%, rgba(4, 102, 200, 0.55) 0%, rgba(2, 62, 125, 0.22) 48%, transparent 78%)",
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
                    transition={INDICATOR_TRANSITION}
                    className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-blue-200 to-transparent shadow-[0_0_16px_rgba(96,165,250,0.95)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Width 3-Card Glass Spotlight Row matching site UI */}
      <FadeIn delay={0.08} className="mt-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={PANEL_TRANSITION}
            className="grid gap-5 sm:grid-cols-3"
          >
            {current.items.map((item) => {
              const ItemIcon = item.icon;
              return (
                <div
                  key={item.title}
                  className="card-spotlight-hover group flex h-full flex-col rounded-3xl p-6"
                >
                  <div className="icon-glass flex h-11 w-11 items-center justify-center rounded-2xl text-blue-200 transition-colors duration-300 group-hover:border-blue-200/40 group-hover:bg-white/15 group-hover:text-white">
                    <ItemIcon className="h-5 w-5" />
                  </div>

                  <h3 className="mt-6 text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1] transition-colors duration-300 group-hover:text-blue-100/80 sm:text-sm">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </FadeIn>
    </section>
  );
}
