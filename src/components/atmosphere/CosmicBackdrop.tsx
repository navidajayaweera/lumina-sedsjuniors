"use client";

import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

const STAR_COORDS = [
  { x: 6, y: 9, r: 0.9, o: 0.42 },
  { x: 14, y: 18, r: 0.65, o: 0.25 },
  { x: 24, y: 7, r: 1.0, o: 0.46 },
  { x: 37, y: 14, r: 0.8, o: 0.3 },
  { x: 51, y: 6, r: 1.1, o: 0.48 },
  { x: 65, y: 17, r: 0.7, o: 0.26 },
  { x: 76, y: 8, r: 0.9, o: 0.38 },
  { x: 88, y: 15, r: 1.0, o: 0.42 },
  { x: 93, y: 28, r: 0.7, o: 0.24 },
  { x: 11, y: 44, r: 0.8, o: 0.24 },
  { x: 31, y: 55, r: 0.9, o: 0.26 },
  { x: 62, y: 50, r: 0.8, o: 0.22 },
  { x: 84, y: 47, r: 1.0, o: 0.3 },
  { x: 19, y: 79, r: 0.9, o: 0.24 },
  { x: 72, y: 84, r: 0.9, o: 0.24 },
];

export function CosmicBackdrop() {
  const reduced = useReducedMotion();
  const leadRef = useRef<HTMLDivElement | null>(null);
  const midRef = useRef<HTMLDivElement | null>(null);
  const tailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      reduced ||
      typeof window === "undefined" ||
      !window.matchMedia("(pointer: fine)").matches
    ) {
      return;
    }

    const lead = leadRef.current;
    const mid = midRef.current;
    const tail = tailRef.current;
    if (!lead || !mid || !tail) return;

    let active = false;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.25;

    let leadX = targetX;
    let leadY = targetY;
    let midX = targetX;
    let midY = targetY;
    let tailX = targetX;
    let tailY = targetY;
    let rafId = 0;

    const tick = () => {
      leadX += (targetX - leadX) * 0.11;
      leadY += (targetY - leadY) * 0.11;
      midX += (leadX - midX) * 0.065;
      midY += (leadY - midY) * 0.065;
      tailX += (midX - tailX) * 0.04;
      tailY += (midY - tailY) * 0.04;

      lead.style.transform = `translate3d(${leadX}px, ${leadY}px, 0) translate(-50%, -50%)`;
      mid.style.transform = `translate3d(${midX}px, ${midY}px, 0) translate(-50%, -50%)`;
      tail.style.transform = `translate3d(${tailX}px, ${tailY}px, 0) translate(-50%, -50%)`;

      const settled =
        Math.abs(targetX - leadX) < 0.2 &&
        Math.abs(targetY - leadY) < 0.2 &&
        Math.abs(leadX - midX) < 0.2 &&
        Math.abs(leadY - midY) < 0.2 &&
        Math.abs(midX - tailX) < 0.2 &&
        Math.abs(midY - tailY) < 0.2;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;

      if (!active) {
        active = true;
        leadX = midX = tailX = e.clientX;
        leadY = midY = tailY = e.clientY;
        lead.style.opacity = "1";
        mid.style.opacity = "1";
        tail.style.opacity = "1";
      }

      targetX = e.clientX;
      targetY = e.clientY;
      schedule();
    };

    const handlePointerLeave = () => {
      active = false;
      lead.style.opacity = "0";
      mid.style.opacity = "0";
      tail.style.opacity = "0";
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener(
        "mouseleave",
        handlePointerLeave
      );
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [reduced]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#020817]"
    >
      {/* Nocturnal Midnight Navy base (#020817 -> #001233 -> #001845) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #001233 0%, #020817 44%, #001233 100%)",
        }}
      />

      {/* Upper-center cobalt-sapphire sky glow (#0466C8 -> #023E7D) */}
      <motion.div
        animate={
          reduced
            ? undefined
            : { opacity: [0.34, 0.46, 0.34], scale: [1, 1.04, 1] }
        }
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-[16%] left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full blur-[160px]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, rgba(4, 102, 200, 0.40) 0%, rgba(3, 83, 164, 0.24) 44%, transparent 74%)",
        }}
      />

      {/* Mid-page observatory navy scatter (#023E7D / #002855) */}
      <motion.div
        animate={
          reduced
            ? undefined
            : { x: [0, -24, 0], y: [0, 14, 0], opacity: [0.22, 0.32, 0.22] }
        }
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute left-[14%] top-[46%] h-[420px] w-[520px] rounded-full blur-[170px]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(2, 62, 125, 0.28) 0%, rgba(0, 40, 85, 0.18) 55%, transparent 78%)",
        }}
      />

      {/* Lower-right celestial cobalt mist (#0353A4 / #0466C8) */}
      <div
        className="absolute -bottom-[14%] right-[8%] h-[460px] w-[540px] rounded-full blur-[165px]"
        style={{
          background:
            "radial-gradient(circle at 50% 60%, rgba(4, 102, 200, 0.20) 0%, rgba(2, 62, 125, 0.18) 46%, transparent 76%)",
        }}
      />

      {/* Site-wide fluid mouse-reactive nebula trail (harmonized with midnight navy/cobalt) */}
      <div
        ref={tailRef}
        className="absolute left-0 top-0 h-[360px] w-[360px] rounded-full opacity-0 blur-[95px] transition-opacity duration-700"
        style={{
          background:
            "radial-gradient(circle, rgba(147, 197, 253, 0.08) 0%, rgba(4, 102, 200, 0.06) 45%, transparent 75%)",
        }}
      />
      <div
        ref={midRef}
        className="absolute left-0 top-0 h-[520px] w-[520px] rounded-full opacity-0 blur-[120px] transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(circle, rgba(2, 62, 125, 0.22) 0%, rgba(0, 40, 85, 0.12) 50%, transparent 78%)",
        }}
      />
      <div
        ref={leadRef}
        className="absolute left-0 top-0 h-[420px] w-[420px] rounded-full opacity-0 blur-[90px] transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(circle, rgba(4, 102, 200, 0.20) 0%, rgba(3, 83, 164, 0.10) 44%, transparent 74%)",
        }}
      />

      {/* Crisp nocturnal starlight pinpoints */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {STAR_COORDS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.x}
            cy={star.y}
            r={star.r * 0.08}
            fill="#E0F2FE"
            fillOpacity={star.o}
          />
        ))}
      </svg>

      {/* Tactile Fractal Noise / Film Grain Layer */}
      <div className="noise-overlay absolute inset-0 opacity-[0.045] mix-blend-overlay" />
    </div>
  );
}

export function AlpineDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 1440 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-8 w-full md:h-11"
        preserveAspectRatio="none"
      >
        <path
          d="M0 56L260 34L480 44L760 14L1030 38L1240 20L1440 36V56H0Z"
          fill="rgba(0, 40, 85, 0.28)"
        />
        <path
          d="M0 56L260 34L480 44L760 14L1030 38L1240 20L1440 36"
          stroke="rgba(147, 197, 253, 0.18)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
