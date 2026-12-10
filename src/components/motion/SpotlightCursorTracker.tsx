"use client";

import { useEffect } from "react";

export function SpotlightCursorTracker() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    let pendingCard: HTMLElement | null = null;
    let pendingX = 0;
    let pendingY = 0;

    const flush = () => {
      rafId = 0;
      if (!pendingCard) return;
      pendingCard.style.setProperty("--spot-x", `${pendingX}px`);
      pendingCard.style.setProperty("--spot-y", `${pendingY}px`);
      pendingCard = null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const card = target.closest(".card-spotlight-hover");
      if (!(card instanceof HTMLElement)) return;

      const rect = card.getBoundingClientRect();
      pendingCard = card;
      pendingX = e.clientX - rect.left;
      pendingY = e.clientY - rect.top;

      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return null;
}
