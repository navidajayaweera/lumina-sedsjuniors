"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X, ArrowUpRight, Trash2 } from "lucide-react";
import { useLumina } from "@/lib/data/store";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";
import type { SubmissionStatus } from "@/lib/competition/constants";

const STATUS_LABELS: Record<SubmissionStatus, string> = {
  PENDING_VERIFICATION: "Pending",
  APPROVED: "Approved",
  SHORTLISTED: "Shortlisted",
  DISQUALIFIED: "Disqualified",
  WITHDRAWN: "Withdrawn",
};

const STATUS_STYLES: Record<SubmissionStatus, string> = {
  PENDING_VERIFICATION: "text-amber-300 border-amber-400/25 bg-amber-400/10",
  APPROVED: "text-emerald-300 border-emerald-400/25 bg-emerald-400/10",
  SHORTLISTED: "text-blue-100 border-blue-300/45 bg-[#0466C8]/25",
  DISQUALIFIED: "text-rose-300 border-rose-400/30 bg-rose-400/10",
  WITHDRAWN: "text-slate-400 border-slate-500/25 bg-slate-500/10",
};

export function TrackEntriesDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    submissions,
    activeCompetitorEmail,
    setActiveCompetitorEmail,
    withdrawSubmission,
  } = useLumina();

  const [emailInput, setEmailInput] = useState(
    activeCompetitorEmail ?? "demo.young@example.lk"
  );

  const normalized = (activeCompetitorEmail ?? "").trim().toLowerCase();
  const mine = submissions.filter(
    (s) => s.competitorEmail.toLowerCase() === normalized
  );
  const activeCount = mine.filter((s) => s.status !== "WITHDRAWN").length;
  const activeTrack = mine.find((s) => s.status !== "WITHDRAWN")?.track;
  const limit = activeTrack === "YOUNG" ? 5 : activeTrack === "OPEN" ? 12 : null;

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end p-0 sm:p-3">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#020611]/82 backdrop-blur-md"
          />

          <motion.aside
            initial={{ x: "100%", opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.7 }}
            transition={{ duration: 0.34, ease: FLUID_EASE }}
            aria-label="Track My Entries"
            className="glass relative z-10 flex h-full w-full max-w-md flex-col overflow-hidden sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-blue-200/10 px-6 py-5">
              <h2 className="text-base font-semibold text-white">My Entries</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setDrawerOpen(false)}
                className="glass-subtle flex h-9 w-9 items-center justify-center rounded-full text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setActiveCompetitorEmail(emailInput.trim());
                }}
                className="flex gap-2"
              >
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Competitor email"
                  className="glass-subtle w-full rounded-full px-4 py-2.5 text-xs text-white placeholder:text-[#647D9E] focus:border-blue-300/50 focus:outline-none"
                />
                <button
                  type="submit"
                  className="glass-interactive shrink-0 rounded-full px-4 py-2 text-xs font-medium text-blue-200"
                >
                  Load
                </button>
              </form>

              {limit !== null && (
                <div className="glass-subtle rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>
                      {activeTrack === "YOUNG" ? "Young Quota" : "Open Total"}
                    </span>
                    <span className="font-mono tabular-nums text-blue-200">
                      {activeCount} / {limit}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#001233]/80">
                    <div
                      className="glass-bar-fill h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (activeCount / limit) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {mine.length === 0 ? (
                <div className="glass-subtle rounded-3xl p-8 text-center">
                  <p className="text-sm text-slate-200">No entries yet.</p>
                  <Link
                    href="/submit"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-white"
                  >
                    Submit a photograph
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {mine.map((entry) => (
                    <div
                      key={entry.id}
                      className="glass-subtle rounded-2xl p-3.5"
                    >
                      <div className="flex gap-3.5">
                        <img
                          src={entry.imageUrl}
                          alt={entry.title}
                          className="h-14 w-18 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">
                            {entry.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#647D9E]">
                            {entry.entryCode}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                STATUS_STYLES[entry.status]
                              }`}
                            >
                              {STATUS_LABELS[entry.status]}
                            </span>

                            {entry.status !== "WITHDRAWN" && (
                              <button
                                type="button"
                                onClick={() => withdrawSubmission(entry.id)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#7E98B8] transition-colors hover:text-rose-300"
                              >
                                <Trash2 className="h-3 w-3" />
                                Withdraw
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-blue-200/10 px-6 py-4">
              <Link
                href="/submit"
                onClick={() => setDrawerOpen(false)}
                className="cta-primary flex w-full items-center justify-center rounded-full py-2.5 text-xs font-semibold"
              >
                New Submission
              </Link>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
