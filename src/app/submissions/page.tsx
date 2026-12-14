"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
  type CompetitionTrack,
  type OpenCategory,
  type SubmissionStatus,
} from "@/lib/competition/constants";
import { getCompetitionPhase } from "@/lib/competition/phase";
import { isEligibleForYoungTrack } from "@/lib/competition/validation";
import { useLumina } from "@/lib/data/store";
import { safeExternalUrl } from "@/lib/env";
import { GENERIC_CONTACT_ERROR, toUserErrorMessage } from "@/lib/userErrors";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";

const STATUS_META: Record<
  SubmissionStatus,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  PENDING_VERIFICATION: {
    label: "Pending Review",
    badgeClass: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    badgeClass: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    icon: CheckCircle2,
  },
  SHORTLISTED: {
    label: "Shortlisted",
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

type StatusFilter =
  | "ACTIVE"
  | "PENDING"
  | "APPROVED"
  | "DISQUALIFIED"
  | "WITHDRAWN";

export default function SubmissionsDashboardPage() {
  const {
    user,
    authLoading,
    dataLoading,
    competitorProfile,
    mySubmissions,
    phaseOverride,
    getCategoryQuotas,
    lockAccountTrack,
    withdrawSubmission,
    signOut,
  } = useLumina();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ACTIVE");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | OpenCategory>(
    "ALL"
  );
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(
    null
  );
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [lockingTrack, setLockingTrack] = useState<CompetitionTrack | null>(
    null
  );
  const [actionError, setActionError] = useState<string | null>(null);

  const quotas = getCategoryQuotas();
  const phaseInfo = getCompetitionPhase(new Date(), phaseOverride);
  const legacyYoungEligible = competitorProfile?.dateOfBirth
    ? isEligibleForYoungTrack(competitorProfile.dateOfBirth)
    : true;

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
      if (statusFilter === "ACTIVE" && entry.status === "WITHDRAWN")
        return false;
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

  const handleLockTrack = async (track: CompetitionTrack) => {
    setActionError(null);
    setLockingTrack(track);
    try {
      await lockAccountTrack(track);
    } catch (err) {
      setActionError(toUserErrorMessage(err, GENERIC_CONTACT_ERROR));
    } finally {
      setLockingTrack(null);
    }
  };

  const handleWithdraw = async (id: string) => {
    setActionError(null);
    setWithdrawingId(id);
    try {
      await withdrawSubmission(id);
      setConfirmWithdrawId(null);
    } catch (err) {
      setActionError(toUserErrorMessage(err, GENERIC_CONTACT_ERROR));
    } finally {
      setWithdrawingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-[960px] items-center justify-center gap-2 px-4 py-28 text-sm text-[#9FB5D1]">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Loading your submissions...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pb-16">
        <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
          <div
            aria-hidden="true"
            className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
          />
          <FadeIn
            immediate
            className="relative mx-auto max-w-[820px] text-center"
          >
            <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              My <span className="text-[#7E98B8]">Submissions</span>
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#9FB5D1] sm:text-base">
              Sign in to view your entries, track review status, and manage your
              Lumina &apos;26 submissions.
            </p>
          </FadeIn>
        </section>

        <div className="px-4 sm:px-6">
          <AuthPanel redirectTo="/submissions" />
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
    totalLimit > 0
      ? Math.min(100, Math.round((totalUsed / totalLimit) * 100))
      : 0;

  const filterTabs: { id: StatusFilter; label: string }[] = [
    { id: "ACTIVE", label: `All (${statusCounts.active})` },
    { id: "PENDING", label: `Pending (${statusCounts.pending})` },
    { id: "APPROVED", label: `Approved (${statusCounts.approved})` },
    ...(statusCounts.disqualified > 0
      ? [
          {
            id: "DISQUALIFIED" as const,
            label: `Disqualified (${statusCounts.disqualified})`,
          },
        ]
      : []),
    ...(statusCounts.withdrawn > 0
      ? [
          {
            id: "WITHDRAWN" as const,
            label: `Withdrawn (${statusCounts.withdrawn})`,
          },
        ]
      : []),
  ];

  return (
    <div className="pb-16">
      {/* Centered Page Hero Matching Website Design Language */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
        />

        <FadeIn
          immediate
          className="relative mx-auto max-w-[820px] text-center"
        >
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            My <span className="text-[#7E98B8]">Submissions</span>
          </h1>
          <p className="mt-3 text-sm text-[#9FB5D1]">
            {competitorProfile?.fullName
              ? `${competitorProfile.fullName} · `
              : ""}
            <span className="text-blue-200">{user.email}</span>
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {quotas.lockedTrack &&
              totalRemaining > 0 &&
              phaseInfo.submissionsAccepting && (
                <Link
                  href="/submit"
                  className="cta-primary inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold leading-none"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  Submit New Entry
                </Link>
              )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="glass-interactive inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium leading-none text-slate-200 hover:text-white"
            >
              <LogOut className="h-4 w-4 shrink-0 text-[#9FB5D1]" />
              Sign Out
            </button>
          </div>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[1060px] space-y-8 px-4 sm:px-6">
        {/* Legacy Account Track Fallback OR Clean Track Overview */}
        {quotas.lockedTrack === null ? (
          <FadeIn className="space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-white">
                Select Your Competition Track
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[#9FB5D1]">
                Once selected, your competition track cannot be changed later.
                Review the{" "}
                <Link
                  href="/rules#tracks"
                  className="font-medium text-blue-300 underline decoration-blue-300/50 underline-offset-2 hover:text-white"
                >
                  Official Rules
                </Link>{" "}
                before choosing.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="glass flex flex-col justify-between rounded-3xl p-7">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Young Competition
                      </h3>
                      <p className="text-xs text-[#9FB5D1]">
                        Under 18 · Up to 5 entries
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#B8CBE3]">
                    For Sri Lankan participants aged 18 or younger as of
                    December 31, 2026. Evaluated together in a single judging
                    pool.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!legacyYoungEligible || lockingTrack !== null}
                  onClick={() => void handleLockTrack("YOUNG")}
                  className="glass-interactive mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {lockingTrack === "YOUNG" && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Select Young Competition
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="glass flex flex-col justify-between rounded-3xl p-7">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Open Competition
                      </h3>
                      <p className="text-xs text-[#9FB5D1]">
                        All ages · Up to 12 entries across 4 categories
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#B8CBE3]">
                    Open to all Sri Lankan citizens across Deep Sky, Solar
                    System, Nightscapes, and People &amp; Space (3 per
                    category).
                  </p>
                </div>

                <button
                  type="button"
                  disabled={lockingTrack !== null}
                  onClick={() => void handleLockTrack("OPEN")}
                  className="cta-primary mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold disabled:opacity-55"
                >
                  {lockingTrack === "OPEN" && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Select Open Competition
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </FadeIn>
        ) : (
          <div className="space-y-6">
            {/* Unified Track & Quota Summary Card */}
            <div className="glass rounded-3xl p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="icon-glass flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-blue-200">
                    {quotas.lockedTrack === "YOUNG" ? (
                      <Sparkles className="h-5 w-5" />
                    ) : (
                      <Users className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                      {quotas.lockedTrack === "YOUNG"
                        ? "Young Competition (Under 18)"
                        : "Open Competition"}
                    </h2>
                    <p className="mt-1 text-xs text-[#9FB5D1] sm:text-sm">
                      {quotas.lockedTrack === "YOUNG"
                        ? "Single judging pool · Editable until December 31, 2026"
                        : "4 categories, max 3 per category · Editable until December 31, 2026"}
                    </p>
                  </div>
                </div>

                <div className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                  <p className="font-mono text-2xl font-bold tabular-nums text-white sm:text-3xl">
                    {totalUsed}
                    <span className="text-base font-normal text-[#7E98B8]">
                      {" "}
                      / {totalLimit}
                    </span>
                  </p>
                  <p className="text-xs text-[#9FB5D1]">
                    {totalRemaining === 0
                      ? "Maximum entries reached"
                      : `${totalRemaining} ${
                          totalRemaining === 1 ? "slot" : "slots"
                        } remaining`}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[#001233]">
                <div
                  className="glass-bar-fill h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Harmonized Cobalt-Lunar Summary Strip */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="glass-subtle rounded-2xl px-4 py-3.5">
                  <p className="text-xs text-[#9FB5D1]">Submitted</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                    {statusCounts.active}
                  </p>
                </div>
                <div className="glass-subtle rounded-2xl px-4 py-3.5">
                  <p className="text-xs text-[#9FB5D1]">Pending Review</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-blue-200">
                    {statusCounts.pending}
                  </p>
                </div>
                <div className="glass-subtle rounded-2xl px-4 py-3.5">
                  <p className="text-xs text-[#9FB5D1]">Approved</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-blue-100">
                    {statusCounts.approved}
                  </p>
                </div>
                <div className="glass-subtle rounded-2xl px-4 py-3.5">
                  <p className="text-xs text-[#9FB5D1]">Remaining</p>
                  <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-white">
                    {totalRemaining}
                  </p>
                </div>
              </div>
            </div>

            {/* Open Competition Category Breakdown (Interactive Filter Cards — Zero Redundant Submit Buttons) */}
            {quotas.lockedTrack === "OPEN" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-white">
                    Categories
                  </h3>
                  {categoryFilter !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("ALL")}
                      className="text-xs font-medium text-blue-300 transition-colors hover:text-white"
                    >
                      Show all categories
                    </button>
                  )}
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {OPEN_CATEGORIES.map((cat) => {
                    const q = quotas.byOpenCategory[cat.id];
                    const catPct = Math.round((q.used / q.limit) * 100);
                    const isSelected = categoryFilter === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setCategoryFilter(isSelected ? "ALL" : cat.id)
                        }
                        className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                          isSelected
                            ? "border-blue-300/60 bg-blue-500/15 shadow-[0_0_24px_-10px_rgba(4,102,200,0.75)]"
                            : "card-spotlight-hover card-spotlight-soft"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="icon-glass flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-blue-200">
                              <Telescope className="h-4 w-4" />
                            </span>
                            <span className="font-mono text-xs tabular-nums text-blue-200">
                              {q.used} / {q.limit}
                            </span>
                          </div>

                          <h4 className="mt-3 text-sm font-semibold text-white">
                            {cat.shortName}
                          </h4>
                          <p className="mt-0.5 text-xs text-[#9FB5D1]">
                            {q.remaining === 0
                              ? "Quota full"
                              : `${q.remaining} ${
                                  q.remaining === 1 ? "slot" : "slots"
                                } left`}
                          </p>
                        </div>

                        <div className="mt-3.5 h-1 overflow-hidden rounded-full bg-[#001233]">
                          <div
                            className="glass-bar-fill h-full rounded-full transition-all duration-500"
                            style={{ width: `${catPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Submitted Entries List */}
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-lg font-semibold text-white sm:text-xl">
              Your Entries{" "}
              <span className="font-normal text-[#7E98B8]">
                ({filteredSubmissions.length})
              </span>
            </h2>

            {mySubmissions.length > 0 && (
              <div className="glass-capsule inline-flex flex-wrap gap-1 self-start rounded-full p-1 sm:self-auto">
                {filterTabs.map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "text-white"
                          : "text-[#8FA8C8] hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="submissions-filter-pill"
                          transition={{ duration: 0.25, ease: FLUID_EASE }}
                          className="glass-pill-active absolute inset-0 rounded-full"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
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
            <div className="glass rounded-3xl p-10 text-center sm:p-14">
              <div className="icon-glass mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-blue-200">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                {mySubmissions.length === 0
                  ? "No Submissions Yet"
                  : "No Matching Entries"}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#9FB5D1]">
                {mySubmissions.length === 0
                  ? "When you upload your photographs, they will appear here so you can track review status, edit, or withdraw them."
                  : "Switch your status or category filter above to view your other submissions."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSubmissions.map((entry) => {
                const meta = STATUS_META[entry.status];
                const StatusIcon = meta.icon;
                const catName =
                  entry.track === "YOUNG"
                    ? "Young Competition"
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
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono font-semibold text-blue-300">
                                {entry.entryCode}
                              </span>
                              <span className="text-[#7E98B8]">·</span>
                              <span className="text-[#9FB5D1]">{catName}</span>
                            </div>
                            <h3 className="mt-1 text-base font-semibold text-white sm:text-lg">
                              {entry.title}
                            </h3>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${meta.badgeClass}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#9FB5D1]">
                          <span>
                            {entry.captureDatesExtra || entry.captureDate}
                          </span>
                          <span>{entry.captureLocation}</span>
                          <span>
                            {entry.opticsModel
                              ? `${entry.cameraModel} · ${entry.opticsModel}`
                              : entry.cameraModel}
                          </span>
                        </div>

                        {(entry.mostPopularOptIn ||
                          entry.isMobileCapture ||
                          entry.astroprocessorOptIn) && (
                          <div className="flex flex-wrap gap-1.5">
                            {entry.mostPopularOptIn && (
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-0.5 text-[11px] text-blue-200">
                                Most Popular
                              </span>
                            )}
                            {entry.isMobileCapture && (
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-0.5 text-[11px] text-blue-200">
                                Best Mobile
                              </span>
                            )}
                            {entry.astroprocessorOptIn && (
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-0.5 text-[11px] text-blue-200">
                                Best Astroprocessor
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

                            {safeExternalUrl(entry.rawDriveUrl) && (
                              <a
                                href={safeExternalUrl(entry.rawDriveUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-blue-200 transition-colors hover:text-white"
                              >
                                <HardDrive className="h-3 w-3" />
                                Drive Link
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}

                            {isLiveInGallery && (
                              <Link
                                href={`/gallery/${entry.id}`}
                                className="glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-emerald-300 transition-colors hover:text-white"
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
                                    <span className="text-xs text-rose-200">
                                      Withdraw entry?
                                    </span>
                                    <button
                                      type="button"
                                      disabled={withdrawingId === entry.id}
                                      onClick={() =>
                                        void handleWithdraw(entry.id)
                                      }
                                      className="rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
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
                                      className="rounded-full px-2.5 py-1 text-xs text-[#9FB5D1] hover:text-white"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmWithdrawId(entry.id)
                                    }
                                    className="inline-flex items-center gap-1.5 text-xs text-rose-300/80 transition-colors hover:text-rose-200"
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
