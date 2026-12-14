"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { TIMELINE_MILESTONES } from "@/lib/competition/constants";
import { getMilestoneStatus } from "@/lib/competition/phase";
import {
  FadeIn,
  FLUID_EASE,
  MOTION_DURATION,
  VIEWPORT_CONFIG,
} from "@/components/motion/MotionPrimitives";

export function HomeTimeline() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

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
    <section className="mx-auto max-w-[960px] px-4 py-14 sm:px-6">
      <FadeIn className="text-center">
        <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
          Competition <span className="text-[#7E98B8]">Timeline</span>
        </h2>
        <p className="mt-2 font-mono text-xs text-blue-300/90">
          December 2026 – January 2027
        </p>
      </FadeIn>

      <div ref={containerRef} className="relative mt-9">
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

        <div className="space-y-3 md:space-y-3.5">
          {TIMELINE_MILESTONES.map((item, idx) => {
            const status = now
              ? getMilestoneStatus(item.startDate, item.endDate, now)
              : "UPCOMING";
            const isLeft = idx % 2 === 0;
            const isActive = status === "ACTIVE";
            const isCompleted = status === "COMPLETED";

            return (
              <motion.div
                key={item.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                whileInView={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{
                  duration: MOTION_DURATION.staggerItem,
                  delay: Math.min(idx * 0.04, 0.2),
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
                  className={`w-full md:w-[calc(50%-1.75rem)] ${
                    isLeft ? "md:text-right" : "md:text-left"
                  }`}
                >
                  <div className="glass-subtle rounded-2xl px-5 py-4 transition-colors duration-300 hover:border-blue-300/30 sm:px-6 sm:py-5">
                    <div
                      className={`flex items-center gap-2.5 ${
                        isLeft ? "md:justify-end" : "md:justify-start"
                      }`}
                    >
                      <span className="font-mono text-xs tabular-nums text-blue-300">
                        {item.dateLabel}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-blue-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
                          Active
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#B8CBE3]">
                      {item.deliverable}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
