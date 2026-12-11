"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label';

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cores = navigator.hardwareConcurrency;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (
      typeof window === "undefined" ||
      !window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (typeof cores === "number" && cores <= 4) ||
      (typeof mem === "number" && mem <= 4)
    ) {
      return;
    }

    const dot = dotRef.current;
    if (!dot) return;

    let visible = false;
    let interactive = false;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.34;
      currentY += (targetY - currentY) * 0.34;

      const scale = interactive ? 1.35 : 1;
      dot.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;

      if (
        Math.abs(targetX - currentX) > 0.1 ||
        Math.abs(targetY - currentY) > 0.1
      ) {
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

      if (!visible) {
        visible = true;
        currentX = e.clientX;
        currentY = e.clientY;
        document.body.classList.add("has-custom-cursor");
        dot.style.opacity = "1";
      }

      targetX = e.clientX;
      targetY = e.clientY;

      const isInteractive =
        e.target instanceof Element &&
        Boolean(e.target.closest(INTERACTIVE_SELECTOR));
      if (isInteractive !== interactive) {
        interactive = isInteractive;
        dot.style.backgroundColor = interactive
          ? "rgba(191, 219, 254, 0.95)"
          : "#e0f2fe";
      }

      schedule();
    };

    const handlePointerLeave = () => {
      visible = false;
      dot.style.opacity = "0";
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      document.body.classList.remove("has-custom-cursor");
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
      ref={dotRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] h-1.5 w-1.5 rounded-full bg-[#e0f2fe] opacity-0 shadow-[0_0_8px_rgba(96,165,250,0.85)] transition-[opacity,background-color] duration-200 will-change-transform"
    />
  );
}
