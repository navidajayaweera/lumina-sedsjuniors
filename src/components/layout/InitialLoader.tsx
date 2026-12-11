"use client";

import React, { useEffect, useState } from "react";

type LoaderPhase = "loading" | "exiting" | "done";

export function InitialLoader() {
  const [phase, setPhase] = useState<LoaderPhase>("loading");
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const minDisplayMs = reduced ? 120 : 450;
    const exitDurationMs = reduced ? 150 : 420;
    const maxWaitMs = 1600;
    const startTime = performance.now();

    let finished = false;
    let exitTimer = 0;
    let unmountTimer = 0;

    // Smooth initial ramp while page resources settle
    const rampRaf = window.requestAnimationFrame(() => {
      setProgress(76);
    });

    const complete = () => {
      if (finished) return;
      finished = true;
      setProgress(100);

      const elapsed = performance.now() - startTime;
      const remaining = Math.max(0, minDisplayMs - elapsed);

      exitTimer = window.setTimeout(() => {
        setPhase("exiting");
        unmountTimer = window.setTimeout(() => {
          setPhase("done");
        }, exitDurationMs);
      }, remaining);
    };

    const waitForReady = async () => {
      const loadPromise =
        document.readyState === "complete"
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              window.addEventListener("load", () => resolve(), { once: true });
            });

      const fontsPromise =
        "fonts" in document && document.fonts?.ready
          ? document.fonts.ready.then(() => undefined).catch(() => undefined)
          : Promise.resolve();

      await Promise.all([loadPromise, fontsPromise]);
      complete();
    };

    void waitForReady();
    const safetyTimer = window.setTimeout(complete, maxWaitMs);

    return () => {
      window.cancelAnimationFrame(rampRaf);
      window.clearTimeout(safetyTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (phase === "done") return null;

  const isExiting = phase === "exiting";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Lumina '26"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#020817] transition-opacity duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle nocturnal cobalt radial aura (zero blur filter cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 42% at 50% 48%, rgba(4, 102, 200, 0.24) 0%, rgba(2, 62, 125, 0.10) 42%, transparent 72%)",
        }}
      />

      <div
        className={`relative flex flex-col items-center px-6 transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExiting ? "scale-[0.98]" : "scale-100"
        }`}
      >
        <img
          src="/logos/lumina-logo.webp"
          alt="Lumina '26"
          width={260}
          height={74}
          decoding="async"
          fetchPriority="high"
          className="h-auto w-[200px] object-contain drop-shadow-[0_0_24px_rgba(4,102,200,0.45)] sm:w-[248px]"
        />

        {/* Minimal cobalt-to-lunar progress bar */}
        <div
          aria-hidden="true"
          className="mt-7 h-[2px] w-44 overflow-hidden rounded-full bg-blue-200/15 sm:w-52"
        >
          <div
            className="glass-bar-fill h-full w-full origin-left rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>

        <p className="mt-3.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#7E98B8]">
          SEDS Juniors Sri Lanka
        </p>
      </div>
    </div>
  );
}
