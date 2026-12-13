"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderKanban,
  HardDrive,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Sparkles,
  Telescope,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import {
  OPEN_CATEGORIES,
  type OpenCategory,
  type SubmissionStatus,
} from "@/lib/competition/constants";
import { getCompetitionPhase } from "@/lib/competition/phase";
import { useLumina } from "@/lib/data/store";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { FadeIn } from "@/components/motion/MotionPrimitives";

const STATUS_META: Record<
  SubmissionStatus,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  PENDING_VERIFICATION: {
    label: "Pending Committee Verification",
    badgeClass: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved · Live in Gallery",
    badgeClass: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    icon: CheckCircle2,
  },
  SHORTLISTED: {
    label: "Shortlisted · Live in Gallery",
    badgeClass: "border-blue-300/45 bg-[#0466C8]/25 text-blue-100",
    icon: Award,
  },
  DISQUALIFIED: {
    label: "Disqualified",
    badgeClass: "border-rose-400/35 bg-rose-500/15 text-rose-200",
    icon: XCircle,
  },
  WITHDRAWN: {
    label: "Withdrawn",
    badgeClass: "border-slate-500/30 bg-slate-500/10 text-slate-400",
    icon: AlertCircle,
  },
};

type StatusFilter = "ACTIVE" | "PENDING" | "APPROVED" | "DISQUALIFIED" | "WITHDRAWN";

export default function SubmissionsDashboardPage() {
  const {
    user,
    authLoading,
    dataLoading,
    competitorProfile,
    mySubmissions,
    phaseOverride,
    getCategoryQuotas,
    withdrawSubmission,
    signOut,
  } = useLumina();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ACTIVE");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | OpenCategory>("ALL");
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const quotas = getCategoryQuotas();
  const phaseInfo = getCompetitionPhase(new Date(), phaseOverride);

  const activeEntries = useMemo(
    () => mySubmissions.filter((s) => s.status !== "WITHDRAWN"),
    [mySubmissions]
  );

  const statusCounts = useMemo(
    () => ({
      active: activeEntries.length,
      pending: activeEntries.filter((s) => s.status === "PENDING_VERIFICATION")
        .length,
      approved: activeEntries.filter(
        (s) => s.status === "APPROVED" || s.status === "SHORTLISTED"
      ).length,
      disqualified: activeEntries.filter((s) => s.status === "DISQUALIFIED")
        .length,
      withdrawn: mySubmissions.filter((s) => s.status === "WITHDRAWN").length,
    }),
    [activeEntries, mySubmissions]
  );

  const filteredSubmissions = useMemo(() => {
    return mySubmissions.filter((entry) => {
      if (statusFilter === "ACTIVE" && entry.status === "WITHDRAWN") return false;
      if (
        statusFilter === "PENDING" &&
        entry.status !== "PENDING_VERIFICATION"
      )
        return false;
      if (
        statusFilter === "APPROVED" &&
        entry.status !== "APPROVED" &&
        entry.status !== "SHORTLISTED"
      )
        return false;
      if (statusFilter === "DISQUALIFIED" && entry.status !== "DISQUALIFIED")
        return false;
      if (statusFilter === "WITHDRAWN" && entry.status !== "WITHDRAWN")
        return false;

      if (
        quotas.lockedTrack === "OPEN" &&
        categoryFilter !== "ALL" &&
        entry.category !== categoryFilter
      ) {
        return false;
      }
      return true;
    });
  }, [mySubmissions, statusFilter, categoryFilter, quotas.lockedTrack]);

  const handleWithdraw = async (id: string) => {
    setActionError(null);
    setWithdrawingId(id);
    try {
      await withdrawSubmission(id);
      setConfirmWithdrawId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not withdraw entry."
      );
    } finally {
      setWithdrawingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-[960px] items-center justify-center gap-2 px-4 py-28 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Loading your submissions dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pb-16">
        <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
          <div
            aria-hidden="true"
            className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
          />
          <FadeIn immediate className="relative mx-auto max-w-[820px] text-center">
            <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              My <span className="text-[#7E98B8]">Submissions</span>
            </h1>
            <p className="mt-2 text-sm text-[#9FB5D1]">
              Sign in to track your Young or Open competition quotas, edit or
              replace entries, and monitor committee verification status.
            </p>
          </FadeIn>
        </section>

        <div className="px-4 sm:px-6">
          <AuthPanel
            title="Competitor Dashboard"
            subtitle="Sign in or create an account to manage your Lumina '26 submissions."
            redirectTo="/submissions"
          />
        </div>
      </div>
    );
  }

  const totalUsed =
    quotas.lockedTrack === "YOUNG"
      ? quotas.youngUsed
      : quotas.lockedTrack === "OPEN"
      ? quotas.openTotalUsed
      : 0;
  const totalLimit =
    quotas.lockedTrack === "YOUNG"
      ? quotas.youngLimit
      : quotas.lockedTrack === "OPEN"
      ? quotas.openTotalLimit
      : 0;
  const totalRemaining = Math.max(0, totalLimit - totalUsed);
  const progressPct =
    totalLimit > 0 ? Math.min(100, Math.round((totalUsed / totalLimit) * 100)) : 0;

  return (
    <div className="pb-16">
      {/* Header Wash */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
        />

        <FadeIn
          immediate
          className="relative mx-auto flex max-w-[1160px] flex-col justify-between gap-5 sm:flex-row sm:items-end"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-blue-300">
              Competitor Submission Dashboard
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              My <span className="text-[#7E98B8]">Submissions</span>
            </h1>
            <p className="mt-2 text-xs text-[#9FB5D1] sm:text-sm">
              {competitorProfile?.fullName
                ? `${competitorProfile.fullName} · ${competitorProfile.affiliation} · `
                : ""}
              <span className="font-mono text-blue-200">{user.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {quotas.lockedTrack && totalRemaining > 0 && (
              <Link
                href={`/submit?track=${quotas.lockedTrack}`}
                className="cta-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Submit New Entry
              </Link>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="glass-interactive inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-400" />
              Sign Out
            </button>
          </div>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[1160px] space-y-8 px-4 sm:px-6">
        {/* Competition Window Status Strip */}
        <div className="glass-subtle flex flex-col justify-between gap-2 rounded-2xl px-5 py-3.5 text-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-slate-200">
            <span
              className={`h-2 w-2 rounded-full ${
                phaseInfo.submissionsAccepting
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                  : "bg-blue-400"
              }`}
            />
            <span className="font-medium">{phaseInfo.headline}</span>
          </div>
          <p className="text-[#8FA8C8]">
            You may edit, replace, or withdraw entries anytime until December
            31, 2026 (11:59 PM SLST).
          </p>
        </div>

        {/* Track Selection (No active entries yet) OR Track-Specific Quota Dashboard */}
        {quotas.lockedTrack === null ? (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Choose Your Competition Track
              </h2>
              <p className="mt-1 text-xs text-[#9FB5D1] sm:text-sm">
                Each participant may compete in only one track. Submitting your
                first photograph locks your account to that track (withdrawing
                all active entries unlocks track selection).
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="glass flex flex-col justify-between rounded-3xl p-7 transition-colors duration-300 hover:border-blue-300/25">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Young Competition (Under 18)
                      </h3>
                      <p className="font-mono text-[11px] text-blue-300">
                        0 / 5 Submitted · 5 Slots Available
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#B8CBE3] sm:text-sm">
                    Exclusively for Sri Lankan participants aged 18 or younger
                    as of December 31, 2026. Evaluated in a single judging pool
                    with up to 5 photographs total.
                  </p>
                </div>

                <Link
                  href="/submit?track=YOUNG"
                  className="glass-interactive mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white"
                >
                  Start Young Track Submission
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="glass flex flex-col justify-between rounded-3xl p-7 transition-colors duration-300 hover:border-blue-300/25">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Open Competition
                      </h3>
                      <p className="font-mono text-[11px] text-blue-300">
                        0 / 12 Submitted · 3 Per Category (4 Categories)
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-[#B8CBE3] sm:text-sm">
                    Open to all Sri Lankan citizens regardless of age across
                    Deep Sky Imaging, Lunar/Solar/Planetary, Nightscapes, and
                    People &amp; Space.
                  </p>
                </div>

                <Link
                  href="/submit?track=OPEN"
                  className="cta-primary mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
                >
                  Start Open Track Submission
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overall Track Quota Summary Card */}
            <div className="glass rounded-3xl p-6 transition-colors duration-300 hover:border-blue-300/25 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="icon-glass flex h-11 w-11 items-center justify-center rounded-2xl text-blue-200">
                    {quotas.lockedTrack === "YOUNG" ? (
                      <Sparkles className="h-5 w-5" />
                    ) : (
                      <Users className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-blue-300">
                      Selected Competition Track
                    </p>
                    <h2 className="text-xl font-bold text-white sm:text-2xl">
                      {quotas.lockedTrack === "YOUNG"
                        ? "Young Competition (Under 18)"
                        : "Open Competition"}
                    </h2>
                  </div>
                </div>

                <div className="flex items-baseline gap-3">
                  <div className="text-right">
                    <p className="font-mono text-2xl font-bold tabular-nums text-white sm:text-3xl">
                      {totalUsed}
                      <span className="text-base font-normal text-[#7E98B8]">
                        {" "}
                        / {totalLimit}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-blue-300">
                      {totalRemaining === 0
                        ? "Quota Full"
                        : `${totalRemaining} submission${totalRemaining === 1 ? "" : "s"} remaining`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#001233]">
                <div
                  className="glass-bar-fill h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Status Breakdown Pills */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="glass-subtle rounded-2xl px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#7E98B8]">
                    Pending Review
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-300">
                    {statusCounts.pending}
                  </p>
                </div>
                <div className="glass-subtle rounded-2xl px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#7E98B8]">
                    Approved / Gallery
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-300">
                    {statusCounts.approved}
                  </p>
                </div>
                <div className="glass-subtle rounded-2xl px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#7E98B8]">
                    Disqualified
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-rose-300">
                    {statusCounts.disqualified}
                  </p>
                </div>
                <div className="glass-subtle rounded-2xl px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#7E98B8]">
                    Slots Remaining
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-blue-200">
                    {totalRemaining}
                  </p>
                </div>
              </div>
            </div>

            {/* Track-Specific Breakdown */}
            {quotas.lockedTrack === "OPEN" ? (
              <div>
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Category Quotas (Max 3 per Category)
                    </h3>
                    <p className="text-xs text-[#9FB5D1]">
                      Track how many entries you have submitted and how many
                      slots remain in each Open category.
                    </p>
                  </div>
                  {categoryFilter !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("ALL")}
                      className="text-xs font-medium text-blue-300 hover:text-white"
                    >
                      Clear category filter
                    </button>
                  )}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {OPEN_CATEGORIES.map((cat) => {
                    const q = quotas.byOpenCategory[cat.id];
                    const catPct = Math.round((q.used / q.limit) * 100);
                    const isSelected = categoryFilter === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                          isSelected
                            ? "border-blue-300/55 bg-blue-500/15"
                            : "glass-subtle hover:border-blue-300/30"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="icon-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-blue-200">
                              <Telescope className="h-4 w-4" />
                            </div>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                                q.remaining === 0
                                  ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                                  : "border-blue-200/20 bg-[#001845]/80 text-blue-200"
                              }`}
                            >
                              {q.used} / {q.limit}
                            </span>
                          </div>

                          <h4 className="mt-3 text-sm font-semibold text-white">
                            {cat.name}
                          </h4>
                          <p className="mt-1 font-mono text-[11px] text-[#8FA8C8]">
                            {q.remaining === 0
                              ? "Category quota full"
                              : `${q.remaining} slot${q.remaining === 1 ? "" : "s"} left`}
                          </p>

                          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#001233]">
                            <div
                              className="glass-bar-fill h-full rounded-full transition-all duration-500"
                              style={{ width: `${catPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2 pt-2">
                          {q.remaining > 0 ? (
                            <Link
                              href={`/submit?track=OPEN&category=${cat.id}`}
                              className="cta-primary inline-flex flex-1 items-center justify-center gap-1 rounded-full py-2 text-[11px] font-semibold"
                            >
                              <Plus className="h-3 w-3" />
                              Submit
                            </Link>
                          ) : (
                            <span className="inline-flex flex-1 items-center justify-center rounded-full border border-white/10 py-2 text-[11px] text-slate-500">
                              Full (3/3)
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setCategoryFilter(isSelected ? "ALL" : cat.id)
                            }
                            className="glass-interactive rounded-full px-3 py-2 text-[11px] font-medium text-slate-200"
                          >
                            {isSelected ? "All" : "Filter"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="glass-subtle flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Young Competition Single Judging Pool
                  </h3>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    All Young entries are evaluated together with no
                    subcategories. You have submitted{" "}
                    <strong className="text-white">
                      {quotas.youngUsed} of {quotas.youngLimit}
                    </strong>{" "}
                    photographs ({quotas.youngRemaining} remaining).
                  </p>
                </div>
                {quotas.youngRemaining > 0 && (
                  <Link
                    href="/submit?track=YOUNG"
                    className="cta-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Young Entry
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {/* Submissions List & Management */}
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-lg font-semibold text-white sm:text-xl">
              Submitted Photographs ({filteredSubmissions.length})
            </h2>

            <div className="glass-capsule inline-flex flex-wrap gap-1 rounded-full p-1">
              {(
                [
                  { id: "ACTIVE", label: `Active (${statusCounts.active})` },
                  { id: "PENDING", label: `Pending (${statusCounts.pending})` },
                  {
                    id: "APPROVED",
                    label: `Approved (${statusCounts.approved})`,
                  },
                  {
                    id: "DISQUALIFIED",
                    label: `Disqualified (${statusCounts.disqualified})`,
                  },
                  {
                    id: "WITHDRAWN",
                    label: `Withdrawn (${statusCounts.withdrawn})`,
                  },
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === tab.id
                      ? "glass-pill-active text-white"
                      : "text-[#8FA8C8] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {actionError && (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {actionError}
            </div>
          )}

          {dataLoading ? (
            <div className="glass-subtle rounded-3xl p-12 text-center text-sm text-[#9FB5D1]">
              Loading your entries...
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="glass rounded-3xl p-12 text-center transition-colors duration-300 hover:border-blue-300/25">
              <FolderKanban className="mx-auto h-9 w-9 text-blue-300/80" />
              <h3 className="mt-4 text-base font-semibold text-white">
                No Entries in This View
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-[#9FB5D1]">
                {mySubmissions.length === 0
                  ? "Submit your first astrophotograph to start filling your competition quota."
                  : "Try switching status or category filters to view your other submissions."}
              </p>
              {totalRemaining > 0 || quotas.lockedTrack === null ? (
                <div className="mt-6">
                  <Link
                    href={
                      quotas.lockedTrack
                        ? `/submit?track=${quotas.lockedTrack}`
                        : "/submit"
                    }
                    className="cta-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Submit Photograph
                  </Link>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSubmissions.map((entry) => {
                const meta = STATUS_META[entry.status];
                const StatusIcon = meta.icon;
                const catName =
                  entry.track === "YOUNG"
                    ? `Young Pool · ${entry.subjectTag || "General"}`
                    : OPEN_CATEGORIES.find((c) => c.id === entry.category)
                        ?.name ?? entry.category;
                const isLiveInGallery =
                  entry.status === "APPROVED" || entry.status === "SHORTLISTED";

                return (
                  <article
                    key={entry.id}
                    className="glass-subtle overflow-hidden rounded-3xl p-4 transition-colors duration-300 hover:border-blue-300/25 sm:p-5"
                  >
                    <div className="grid gap-5 md:grid-cols-12 md:items-center">
                      {/* Thumbnail */}
                      <div className="overflow-hidden rounded-2xl bg-[#020611] md:col-span-3">
                        <img
                          src={entry.imageUrl}
                          alt={entry.title}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>

                      {/* Details */}
                      <div className="space-y-3 md:col-span-9">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold text-blue-300">
                                {entry.entryCode}
                              </span>
                              <span className="text-xs text-[#7E98B8]">·</span>
                              <span className="text-xs text-[#9FB5D1]">
                                {catName}
                              </span>
                            </div>
                            <h3 className="mt-1 text-base font-semibold text-white sm:text-lg">
                              {entry.title}
                            </h3>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${meta.badgeClass}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#9FB5D1]">
                          <span>Captured {entry.captureDate}</span>
                          <span>{entry.captureLocation}</span>
                          <span>
                            {entry.cameraModel} · {entry.opticsModel}
                          </span>
                          <span>
                            {entry.totalIntegrationTime || entry.shutterExposure}
                          </span>
                        </div>

                        {/* Special Award Badges */}
                        {(entry.mostPopularOptIn ||
                          entry.isMobileCapture ||
                          entry.astroprocessorOptIn) && (
                          <div className="flex flex-wrap gap-1.5">
                            {entry.mostPopularOptIn && (
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-0.5 text-[10px] text-blue-200">
                                Most Popular Opt-In
                              </span>
                            )}
                            {entry.isMobileCapture && (
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-0.5 text-[10px] text-blue-200">
                                Best Mobile Opt-In
                              </span>
                            )}
                            {entry.astroprocessorOptIn && (
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-0.5 text-[10px] text-blue-200">
                                Best Astroprocessor Opt-In
                              </span>
                            )}
                          </div>
                        )}

                        {entry.moderationNote && (
                          <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2 text-xs text-amber-100">
                            <span className="font-semibold text-amber-200">
                              Committee Note:{" "}
                            </span>
                            {entry.moderationNote}
                          </div>
                        )}

                        {/* Actions Row */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-200/10 pt-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {phaseInfo.submissionsAccepting &&
                              entry.status !== "WITHDRAWN" && (
                              <Link
                                href={`/submit?edit=${entry.id}`}
                                className="glass-interactive inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white"
                              >
                                <Pencil className="h-3 w-3 text-blue-300" />
                                Edit / Replace
                              </Link>
                            )}

                            {entry.rawDriveUrl && (
                              <a
                                href={entry.rawDriveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-blue-200 hover:text-white"
                              >
                                <HardDrive className="h-3 w-3" />
                                Drive Proof
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}

                            {isLiveInGallery && (
                              <Link
                                href={`/gallery/${entry.id}`}
                                className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-emerald-300 hover:text-white"
                              >
                                View in Gallery
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            )}
                          </div>

                          {phaseInfo.submissionsAccepting &&
                            entry.status !== "WITHDRAWN" && (
                            <div>
                              {confirmWithdrawId === entry.id ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] text-rose-200">
                                    Withdraw &amp; free slot?
                                  </span>
                                  <button
                                    type="button"
                                    disabled={withdrawingId === entry.id}
                                    onClick={() => void handleWithdraw(entry.id)}
                                    className="rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                                  >
                                    {withdrawingId === entry.id ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      "Confirm"
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmWithdrawId(null)}
                                    className="rounded-full px-2.5 py-1 text-[11px] text-slate-400 hover:text-white"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmWithdrawId(entry.id)}
                                  className="inline-flex items-center gap-1 text-xs text-rose-300/80 transition-colors hover:text-rose-200"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Withdraw
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
