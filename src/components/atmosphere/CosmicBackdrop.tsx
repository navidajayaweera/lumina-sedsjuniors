"use client";

import React, { useEffect, useRef } from "react";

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

function isLowPowerDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (typeof cores === "number" && cores <= 4) || (typeof mem === "number" && mem <= 4);
}

export function CosmicBackdrop() {
  const leadRef = useRef<HTMLDivElement | null>(null);
  const midRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      isLowPowerDevice()
    ) {
      return;
    }

    const lead = leadRef.current;
    const mid = midRef.current;
    if (!lead || !mid) return;

    let active = false;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.25;

    let leadX = targetX;
    let leadY = targetY;
    let midX = targetX;
    let midY = targetY;
    let rafId = 0;

    const tick = () => {
      leadX += (targetX - leadX) * 0.11;
      leadY += (targetY - leadY) * 0.11;
      midX += (leadX - midX) * 0.06;
      midY += (leadY - midY) * 0.06;

      lead.style.transform = `translate3d(${leadX}px, ${leadY}px, 0) translate(-50%, -50%)`;
      mid.style.transform = `translate3d(${midX}px, ${midY}px, 0) translate(-50%, -50%)`;

      const settled =
        Math.abs(targetX - leadX) < 0.3 &&
        Math.abs(targetY - leadY) < 0.3 &&
        Math.abs(leadX - midX) < 0.3 &&
        Math.abs(leadY - midY) < 0.3;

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
        leadX = midX = e.clientX;
        leadY = midY = e.clientY;
        lead.style.opacity = "1";
        mid.style.opacity = "1";
      }

      targetX = e.clientX;
      targetY = e.clientY;
      schedule();
    };

    const handlePointerLeave = () => {
      active = false;
      lead.style.opacity = "0";
      mid.style.opacity = "0";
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
  }, []);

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

      {/* Upper-center cobalt-sapphire sky glow (soft radial gradient, zero GPU blur filter) */}
      <div
        className="aurora-pulse absolute -top-[22%] left-1/2 h-[760px] w-[1240px] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(ellipse 52% 48% at 50% 42%, rgba(4, 102, 200, 0.28) 0%, rgba(3, 83, 164, 0.14) 38%, rgba(2, 62, 125, 0.05) 60%, transparent 76%)",
        }}
      />

      {/* Mid-page observatory navy scatter (soft radial gradient, zero GPU blur filter) */}
      <div
        className="nebula-drift absolute left-[6%] top-[38%] h-[640px] w-[760px] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(2, 62, 125, 0.22) 0%, rgba(0, 40, 85, 0.11) 46%, transparent 74%)",
        }}
      />

      {/* Lower-right celestial cobalt mist (soft radial gradient, zero GPU blur filter) */}
      <div
        className="absolute -bottom-[20%] right-[2%] h-[680px] w-[760px] rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 56%, rgba(4, 102, 200, 0.16) 0%, rgba(2, 62, 125, 0.10) 40%, transparent 72%)",
        }}
      />

      {/* Site-wide fluid mouse-reactive nebula trail (soft radial gradients, no blur filter) */}
      <div
        ref={midRef}
        className="absolute left-0 top-0 h-[660px] w-[660px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(2, 62, 125, 0.16) 0%, rgba(0, 40, 85, 0.08) 42%, transparent 70%)",
        }}
      />
      <div
        ref={leadRef}
        className="absolute left-0 top-0 h-[520px] w-[520px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(4, 102, 200, 0.16) 0%, rgba(3, 83, 164, 0.08) 38%, transparent 68%)",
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

      {/* Tactile Fractal Noise / Film Grain Layer (desktop only, normal blend for GPU efficiency) */}
      <div className="noise-overlay absolute inset-0 hidden opacity-[0.028] sm:block" />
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
