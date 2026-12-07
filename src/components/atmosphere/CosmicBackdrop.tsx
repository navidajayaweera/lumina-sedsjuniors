"use client";

import React from "react";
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
