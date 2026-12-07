"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatCountdown, getCompetitionPhase } from "@/lib/competition/phase";
import { useLumina } from "@/lib/data/store";

export function LiveStatusBar() {
  const { resultsPublished } = useLumina();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const info = getCompetitionPhase(
    now ?? new Date("2026-12-07T12:00:00+05:30"),
    resultsPublished ? "RESULTS_PUBLISHED" : null
  );
  const countdown = now ? formatCountdown(info.countdownTargetIso, now) : "--:--:--:--";

  return (
    <div className="relative z-30 border-b border-blue-200/10 bg-[#001233]/80 px-4 py-2 text-[11px] text-[#9FB5D1] backdrop-blur-md">
      <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-3 text-center">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            info.isUrgent
              ? "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.85)]"
              : "bg-[#0466C8] shadow-[0_0_10px_rgba(96,165,250,0.9)]"
          }`}
        />
        <span className="truncate text-slate-200">{info.headline}</span>
        {info.countdownTargetIso && (
          <span className="hidden font-mono tabular-nums text-blue-200 sm:inline">
            {countdown}
          </span>
        )}
        <Link
          href={info.ctaHref}
          className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-300 transition-colors hover:text-white"
        >
          {info.ctaLabel}
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
