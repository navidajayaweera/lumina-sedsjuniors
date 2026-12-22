"use client";

import { useEffect } from "react";

export function SpotlightCursorTracker() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !window.matchMedia("(pointer: fine)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    let activeCard: HTMLElement | null = null;
    let lastTarget: EventTarget | null = null;
    let cachedRect: DOMRect | null = null;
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

    const invalidateRect = () => {
      cachedRect = null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const target = e.target;
      if (!(target instanceof Element)) return;

      if (target !== lastTarget) {
        lastTarget = target;
        const card = target.closest(".card-spotlight-hover");
        if (!(card instanceof HTMLElement)) {
          activeCard = null;
          cachedRect = null;
          return;
        }
        if (card !== activeCard) {
          activeCard = card;
          cachedRect = card.getBoundingClientRect();
        }
      }

      if (!activeCard) return;

      if (!cachedRect) {
        cachedRect = activeCard.getBoundingClientRect();
      }

      pendingCard = activeCard;
      pendingX = e.clientX - cachedRect.left;
      pendingY = e.clientY - cachedRect.top;

      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return null;
}
