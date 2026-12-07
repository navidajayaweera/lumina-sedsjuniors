"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { TIMELINE_MILESTONES } from "@/lib/competition/constants";
import { getMilestoneStatus } from "@/lib/competition/phase";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";

export function HomeTimeline() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 75%", "end 70%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <section className="mx-auto max-w-[1040px] px-4 py-20 sm:px-6">
      <FadeIn className="text-center">
        <span className="kicker-pill">Mission Schedule</span>
        <h2 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
          Competition <span className="text-[#7E98B8]">Timeline</span>
        </h2>
        <p className="mt-2 font-mono text-xs text-blue-300/90">
          November 2026 – January 2027
        </p>
      </FadeIn>

      <div ref={containerRef} className="relative mt-14">
        {/* Static Hairline Spine Track */}
        <div
          aria-hidden="true"
          className="absolute bottom-4 left-4 top-4 w-px bg-gradient-to-b from-transparent via-blue-200/20 to-transparent md:left-1/2 md:-translate-x-1/2"
        />

        {/* Animated Scroll-Linked Cobalt-Lunar Progress Beam */}
        <motion.div
          aria-hidden="true"
          style={{
            scaleY: reduced ? 1 : smoothProgress,
            transformOrigin: "top",
          }}
          className="absolute bottom-4 left-4 top-4 w-[2px] rounded-full bg-gradient-to-b from-[#023E7D] via-[#0466C8] to-[#E0F2FE] shadow-[0_0_20px_rgba(4,102,200,0.85)] md:left-1/2 md:-translate-x-1/2"
        />

        <div className="space-y-5 md:space-y-7">
          {TIMELINE_MILESTONES.map((item, idx) => {
            const status = getMilestoneStatus(item.startDate, item.endDate);
            const isLeft = idx % 2 === 0;
            const isActive = status === "ACTIVE";
            const isCompleted = status === "COMPLETED";

            return (
              <motion.div
                key={item.id}
                initial={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, y: 18, x: isLeft ? -14 : 14 }
                }
                whileInView={
                  reduced ? { opacity: 1 } : { opacity: 1, y: 0, x: 0 }
                }
                viewport={{ once: true, margin: "-60px" }}
                transition={{
                  duration: 0.54,
                  delay: Math.min(idx * 0.04, 0.24),
                  ease: FLUID_EASE,
                }}
                className={`relative flex items-center pl-12 md:pl-0 ${
                  isLeft ? "md:justify-start" : "md:justify-end"
                }`}
              >
                {/* Luminous Node on Spine */}
                <div
                  className={`absolute left-4 top-1/2 z-10 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-all md:left-1/2 ${
                    isActive
                      ? "border-blue-100 bg-[#0466C8]/75 shadow-[0_0_22px_rgba(96,165,250,0.95)]"
                      : isCompleted
                      ? "border-blue-300/60 bg-[#0353A4]/65"
                      : "border-blue-200/20 bg-[#001233]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive
                        ? "bg-white"
                        : isCompleted
                        ? "bg-blue-200"
                        : "bg-[#647D9E]"
                    }`}
                  />
                </div>

                {/* Milestone Card */}
                <div
                  className={`w-full md:w-[calc(50%-2.25rem)] ${
                    isLeft ? "md:text-right" : "md:text-left"
                  }`}
                >
                  <div
                    className={`group relative overflow-hidden rounded-2xl p-5 sm:p-6 transition-all duration-300 ${
                      isActive ? "card-spotlight" : "glass-interactive"
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2.5 ${
                        isLeft ? "md:justify-end" : "md:justify-start"
                      }`}
                    >
                      <span className="font-mono text-[11px] tabular-nums text-blue-300">
                        {item.dateLabel}
                      </span>
                      {isActive && (
                        <span className="rounded-full border border-blue-200/45 bg-[#0466C8]/40 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                          Active
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 text-sm font-semibold text-white sm:text-base">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#9FB5D1]">
                      {item.deliverable}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <FadeIn className="mt-12 flex justify-center">
        <Link
          href="/overview#webinars"
          className="glass-interactive inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-medium text-blue-200 hover:text-white"
        >
          View Zoom Webinar Schedule
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </FadeIn>
    </section>
  );
}
