"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useLumina } from "@/lib/data/store";

export default function TrackFallbackPage() {
  const { setDrawerOpen, submissions, activeCompetitorEmail } = useLumina();

  useEffect(() => {
    setDrawerOpen(true);
  }, [setDrawerOpen]);

  const count = submissions.filter(
    (s) =>
      activeCompetitorEmail &&
      s.competitorEmail.toLowerCase() === activeCompetitorEmail.toLowerCase() &&
      s.status !== "WITHDRAWN"
  ).length;

  return (
    <div className="mx-auto max-w-[780px] px-4 py-24 text-center sm:px-6">
      <div className="card-spotlight rounded-3xl p-10">
        <span className="kicker-pill">Competitor Portal</span>
        <h1 className="mt-4 text-3xl font-bold tracking-[-0.025em] text-white">
          My Entries
        </h1>
        <p className="mt-2 text-sm text-[#9FB5D1]">
          Active entries:{" "}
          <span className="font-mono font-semibold text-blue-200">{count}</span>
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="cta-primary rounded-full px-6 py-2.5 text-xs font-semibold"
          >
            Open Entry Tracker
          </button>
          <Link
            href="/submit"
            className="glass-interactive rounded-full px-6 py-2.5 text-xs font-medium text-white"
          >
            Submit New Entry
          </Link>
        </div>
      </div>
    </div>
  );
}
