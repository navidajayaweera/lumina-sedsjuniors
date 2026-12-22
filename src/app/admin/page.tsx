"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  HardDrive,
  Heart,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Sliders,
  Square,
  UploadCloud,
  X,
} from "lucide-react";
import {
  OPEN_CATEGORIES,
  type SubmissionStatus,
} from "@/lib/competition/constants";
import type { SiteMode } from "@/lib/competition/phase";
import type { GallerySubmission } from "@/lib/data/types";
import { useLumina } from "@/lib/data/store";
import { safeExternalUrl } from "@/lib/env";
import { FadeIn } from "@/components/motion/MotionPrimitives";
import { GlassSelect } from "@/components/ui/GlassSelect";

const ADMIN_OVERRIDE_STORAGE_KEY = "lumina_admin_validation_override";

type AdminTab = "SUBMISSIONS" | "MODE";
type QueueFilter =
  | "PENDING_VERIFICATION"
  | "ALL"
  | "APPROVED"
  | "SHORTLISTED"
  | "DISQUALIFIED"
  | "WITHDRAWN";

interface AdminSessionInfo {
  email: string;
  role: "admin";
  mode: "supabase";
}

const SITE_MODES: {
  id: SiteMode;
  label: string;
  summary: string;
  icon: typeof Clock;
}[] = [
  {
    id: "PRE_SUBMISSION",
    label: "Pre-Submissions",
    summary: "Countdown to opening. Submission portal closed.",
    icon: Clock,
  },
  {
    id: "SUBMISSIONS_OPEN",
    label: "Submissions Open",
    summary: "Portal open for new entries, edits, and withdrawals.",
    icon: UploadCloud,
  },
  {
    id: "SUBMISSIONS_CLOSED",
    label: "Submissions Closed",
    summary: "Portal locked. Gallery and verification active.",
    icon: Lock,
  },
  {
    id: "ARCHIVE",
    label: "Website Archive",
    summary: "Read-only Lumina '26 exhibition archive.",
    icon: Archive,
  },
];

const STATUS_BADGES: Record<SubmissionStatus, string> = {
  PENDING_VERIFICATION: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  APPROVED: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  SHORTLISTED: "border-blue-300/40 bg-blue-500/15 text-blue-100",
  DISQUALIFIED: "border-rose-400/30 bg-rose-500/10 text-rose-200",
  WITHDRAWN: "border-slate-500/25 bg-slate-500/10 text-slate-400",
};

function formatBytes(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminPage() {
  const { refreshData: refreshPublicStore, signOut: signOutSupabase } =
    useLumina();

  const [checkingSession, setCheckingSession] = useState(true);
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(
    null
  );

  // Login Form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Admin Data
  const [loadingData, setLoadingData] = useState(false);
  const [allSubmissions, setAllSubmissions] = useState<GallerySubmission[]>([]);
  const [siteMode, setSiteMode] = useState<SiteMode | null>(null);
  const [votingOpen, setVotingOpen] = useState(false);
  const [formOverride, setFormOverride] = useState(false);

  // UI State
  const [tab, setTab] = useState<AdminTab>("SUBMISSIONS");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>(
    "PENDING_VERIFICATION"
  );
  const [trackFilter, setTrackFilter] = useState<"ALL" | "YOUNG" | "OPEN">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [noteInput, setNoteInput] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setFormOverride(
        window.localStorage.getItem(ADMIN_OVERRIDE_STORAGE_KEY) === "true"
      );
    }
  }, []);

  const toggleFormOverride = () => {
    const next = !formOverride;
    setFormOverride(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_OVERRIDE_STORAGE_KEY, String(next));
    }
  };

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/submissions", { cache: "no-store" });
      if (res.status === 401) {
        setAdminSession(null);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || "Failed to load submissions.",
        });
        return;
      }
      setAdminSession(data.session);
      setAllSubmissions(data.submissions ?? []);
      setSiteMode(data.siteMode ?? null);
      setVotingOpen(Boolean(data.votingOpen));
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.authenticated) {
          setAdminSession({
            email: data.email,
            role: data.role,
            mode: data.mode,
          });
          void loadAdminData();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || "Authentication failed.");
        return;
      }
      setAdminSession({
        email: data.email,
        role: data.role,
        mode: data.mode,
      });
      setLoginPassword("");
      await loadAdminData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
      await signOutSupabase();
    } catch {
      // Clear local admin view even if network request fails
    } finally {
      setAdminSession(null);
      setAllSubmissions([]);
    }
  };

  const stats = useMemo(
    () => ({
      total: allSubmissions.length,
      pending: allSubmissions.filter((s) => s.status === "PENDING_VERIFICATION")
        .length,
      approved: allSubmissions.filter((s) => s.status === "APPROVED").length,
      shortlisted: allSubmissions.filter((s) => s.status === "SHORTLISTED")
        .length,
      disqualified: allSubmissions.filter((s) => s.status === "DISQUALIFIED")
        .length,
      young: allSubmissions.filter(
        (s) => s.track === "YOUNG" && s.status !== "WITHDRAWN"
      ).length,
      open: allSubmissions.filter(
        (s) => s.track === "OPEN" && s.status !== "WITHDRAWN"
      ).length,
    }),
    [allSubmissions]
  );

  const filteredQueue = useMemo(() => {
    return allSubmissions.filter((item) => {
      if (queueFilter !== "ALL" && item.status !== queueFilter) return false;
      if (trackFilter !== "ALL" && item.track !== trackFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay =
          `${item.entryCode} ${item.title} ${item.photographerName} ${item.photographerEmail ?? ""} ${item.captureLocation} ${item.cameraModel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allSubmissions, queueFilter, trackFilter, searchQuery]);

  const activeEntry =
    filteredQueue.find((s) => s.id === selectedId) ??
    allSubmissions.find((s) => s.id === selectedId) ??
    filteredQueue[0] ??
    allSubmissions[0];

  useEffect(() => {
    if (!activeEntry) return;
    setSelectedId(activeEntry.id);
    setNoteInput(activeEntry.moderationNote ?? "");
  }, [activeEntry?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const runAdminPatch = async (
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Action failed." });
        return null;
      }
      setFeedback({ type: "ok", text: successMsg });
      await Promise.all([loadAdminData(), refreshPublicStore()]);
      return data;
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Action failed.",
      });
      return null;
    } finally {
      setActionBusy(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-32 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Loading...
      </div>
    );
  }

  if (!adminSession) {
    return (
      <div className="relative -mt-20 pb-20 pt-32 sm:-mt-24 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-55"
        />
        <div className="relative mx-auto max-w-md px-4 sm:px-6">
          <div className="glass rounded-3xl p-7 transition-colors duration-300 hover:border-blue-300/25 sm:p-9">
            <div className="text-center">
              <div className="icon-glass mx-auto flex h-11 w-11 items-center justify-center rounded-2xl text-blue-200">
                <Lock className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-2xl font-bold tracking-[-0.025em] text-white">
                Admin <span className="text-[#7E98B8]">Sign In</span>
              </h1>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@sedsjuniors.org"
                  className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/50 focus:outline-none"
                />
              </div>

              {loginError && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="cta-primary flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-semibold disabled:opacity-60"
              >
                {loginBusy ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const activeModeLabel =
    SITE_MODES.find((m) => m.id === siteMode)?.label ?? "Auto (Schedule)";

  return (
    <div className="pb-16">
      {/* Unified Lumina Page Header Wash */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-6 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
        />

        <FadeIn
          immediate
          className="relative mx-auto max-w-[860px] text-center"
        >
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Admin <span className="text-[#7E98B8]">Panel</span>
          </h1>
          <p className="mx-auto mt-3 font-mono text-xs text-[#9FB5D1]">
            {adminSession.email} · Mode:{" "}
            <span className="text-blue-200">{activeModeLabel}</span> · Voting:{" "}
            <span className={votingOpen ? "text-emerald-300" : "text-slate-400"}>
              {votingOpen ? "Live" : "Off"}
            </span>
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <div className="glass-capsule inline-flex rounded-full p-1">
              {(
                [
                  {
                    id: "SUBMISSIONS",
                    label: `Submissions (${stats.pending})`,
                  },
                  { id: "MODE", label: "Site Mode" },
                ] as { id: AdminTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                    tab === item.id
                      ? "glass-pill-active text-white"
                      : "text-[#8FA8C8] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={loadingData}
              aria-label="Refresh"
              className="glass-interactive flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="glass-interactive inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-slate-200 hover:border-rose-300/40 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[1280px] space-y-5 px-4 sm:px-6">
        {/* Compact Summary Counters */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="glass-subtle rounded-2xl px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
              Pending
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-200">
              {stats.pending}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              Approved
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-200">
              {stats.approved}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
              Shortlisted
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-blue-100">
              {stats.shortlisted}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
              Disqualified
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-rose-200">
              {stats.disqualified}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8FA8C8]">
              Young
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-white">
              {stats.young}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8FA8C8]">
              Open
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-white">
              {stats.open}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs ${
              feedback.type === "err"
                ? "border-rose-400/35 bg-rose-500/10 text-rose-200"
                : "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* TAB 1: SUBMISSIONS VERIFICATION & GALLERY APPROVAL */}
        {tab === "SUBMISSIONS" && (
          <div className="space-y-5">
            {/* Filter Strip */}
            <div className="glass-subtle flex flex-col justify-between gap-3 rounded-2xl p-3.5 sm:p-4 xl:flex-row xl:items-center">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      id: "PENDING_VERIFICATION",
                      label: `Pending (${stats.pending})`,
                    },
                    { id: "ALL", label: `All (${stats.total})` },
                    { id: "APPROVED", label: `Approved (${stats.approved})` },
                    {
                      id: "SHORTLISTED",
                      label: `Shortlisted (${stats.shortlisted})`,
                    },
                    {
                      id: "DISQUALIFIED",
                      label: `Disqualified (${stats.disqualified})`,
                    },
                    { id: "WITHDRAWN", label: "Withdrawn" },
                  ] as { id: QueueFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setQueueFilter(f.id)}
                    className={`inline-flex h-9 items-center rounded-full px-3.5 text-xs font-medium transition-colors ${
                      queueFilter === f.id
                        ? "glass-pill-active text-white"
                        : "border border-blue-200/15 bg-[#001845]/50 text-[#9FB5D1] hover:border-blue-300/25 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <GlassSelect
                  value={trackFilter}
                  onChange={(val) =>
                    setTrackFilter(val as "ALL" | "YOUNG" | "OPEN")
                  }
                  ariaLabel="Filter by track"
                  variant="pill"
                  className="w-full sm:w-40"
                  options={[
                    { value: "ALL", label: "All Tracks" },
                    { value: "YOUNG", label: "Young Track" },
                    { value: "OPEN", label: "Open Track" },
                  ]}
                />

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8FA8C8]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search entries..."
                    className="h-9 w-full rounded-full border border-blue-200/15 bg-[#001233] pl-9 pr-4 text-xs text-white placeholder:text-[#8FA8C8] focus:border-blue-300/45 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Queue List */}
              <div className="glass max-h-[76vh] overflow-y-auto rounded-3xl p-4 lg:col-span-4">
                <h2 className="px-2 pb-3 font-mono text-[11px] uppercase tracking-wider text-[#8FA8C8]">
                  Queue ({filteredQueue.length})
                </h2>
                {filteredQueue.length === 0 ? (
                  <p className="px-2 py-10 text-center text-xs text-slate-400">
                    No entries found.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredQueue.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`w-full rounded-2xl border p-3 text-left transition-colors duration-200 ${
                          activeEntry?.id === item.id
                            ? "border-blue-300/45 bg-blue-500/15"
                            : "glass-subtle hover:border-blue-300/25"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="h-11 w-14 shrink-0 rounded-lg bg-[#020611] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-100">
                              {item.title}
                            </p>
                            <p className="truncate text-[11px] text-slate-400">
                              {item.photographerName} · {item.track}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-blue-300">
                                {item.entryCode}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[9px] font-medium ${
                                  STATUS_BADGES[item.status]
                                }`}
                              >
                                {item.status.replace("_", " ")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Entry Inspector */}
              {activeEntry ? (
                <div className="glass space-y-6 rounded-3xl p-6 sm:p-8 lg:col-span-8">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-blue-200/10 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-300">
                          {activeEntry.entryCode}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                            STATUS_BADGES[activeEntry.status]
                          }`}
                        >
                          {activeEntry.status.replace("_", " ")}
                        </span>
                        <span className="rounded-full border border-blue-200/15 bg-[#001845]/75 px-2.5 py-0.5 text-[10px] text-blue-200">
                          {activeEntry.track} ·{" "}
                          {activeEntry.track === "YOUNG"
                            ? activeEntry.subjectTag || "Single Pool"
                            : OPEN_CATEGORIES.find(
                                (c) => c.id === activeEntry.category
                              )?.shortName ?? activeEntry.category}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-xl font-bold text-white">
                        {activeEntry.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {activeEntry.mostPopularOptIn && (
                        <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-1 text-[10px] text-blue-200">
                          Most Popular
                        </span>
                      )}
                      {activeEntry.isMobileCapture && (
                        <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-1 text-[10px] text-blue-200">
                          Best Mobile
                        </span>
                      )}
                      {activeEntry.astroprocessorOptIn && (
                        <span className="rounded-full border border-blue-200/20 bg-[#001845]/75 px-2.5 py-1 text-[10px] text-blue-200">
                          Best Astroprocessor
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Preview */}
                    <div className="space-y-3">
                      <div className="overflow-hidden rounded-2xl bg-[#020611]">
                        <img
                          src={activeEntry.imageUrl}
                          alt={activeEntry.title}
                          className="aspect-[4/3] w-full object-contain"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#9FB5D1]">
                        <span>
                          {activeEntry.imageWidth && activeEntry.imageHeight
                            ? `${activeEntry.imageWidth} × ${activeEntry.imageHeight} px`
                            : "Resolution N/A"}
                          {activeEntry.imageFileSize
                            ? ` · ${formatBytes(activeEntry.imageFileSize)}`
                            : ""}
                        </span>
                        {safeExternalUrl(activeEntry.imageUrl) && (
                          <a
                            href={safeExternalUrl(activeEntry.imageUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-300 transition-colors hover:text-white"
                          >
                            Open Image
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      {activeEntry.description && (
                        <div className="glass-subtle rounded-2xl p-4 text-xs leading-relaxed text-[#B8CBE3]">
                          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-blue-300">
                            Description
                          </p>
                          {activeEntry.description}
                        </div>
                      )}
                    </div>

                    {/* Raw Proof & Actions */}
                    <div className="flex flex-col justify-between gap-4">
                      <div className="glass-subtle rounded-2xl p-4 text-xs">
                        <div className="flex items-center gap-2 text-blue-200">
                          <HardDrive className="h-4 w-4" />
                          <span className="font-semibold">Raw Proof</span>
                        </div>

                        {activeEntry.rawDriveUrl ? (
                          <div className="mt-2.5 space-y-2">
                            <p className="break-all font-mono text-[11px] text-slate-300">
                              {activeEntry.rawDriveUrl}
                            </p>
                            {safeExternalUrl(activeEntry.rawDriveUrl) ? (
                              <a
                                href={safeExternalUrl(activeEntry.rawDriveUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cta-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                              >
                                Open Drive Folder
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <p className="flex items-center gap-1.5 text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Invalid verification URL protocol
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="mt-2 flex items-center gap-1.5 text-amber-300">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            No verification link attached
                          </p>
                        )}
                      </div>

                      <div className="glass-subtle rounded-2xl p-4 text-xs">
                        <dl className="space-y-1.5 text-slate-300">
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Photographer</dt>
                            <dd className="text-right text-white">
                              {activeEntry.photographerName}
                            </dd>
                          </div>
                          {activeEntry.photographerEmail && (
                            <div className="flex justify-between gap-2">
                              <dt className="text-slate-500">Contact</dt>
                              <dd className="truncate text-right font-mono text-[11px]">
                                {activeEntry.photographerEmail}
                                {activeEntry.photographerPhone
                                  ? ` · ${activeEntry.photographerPhone}`
                                  : ""}
                              </dd>
                            </div>
                          )}
                          {activeEntry.photographerNic && (
                            <div className="flex justify-between gap-2">
                              <dt className="text-slate-500">NIC Number</dt>
                              <dd className="text-right font-mono text-[11px] text-white">
                                {activeEntry.photographerNic}
                              </dd>
                            </div>
                          )}
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Affiliation</dt>
                            <dd className="text-right">
                              {activeEntry.affiliation
                                ? `${activeEntry.affiliation} (${activeEntry.district})`
                                : activeEntry.district}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Capture Date</dt>
                            <dd className="text-right font-mono">
                              {activeEntry.captureDate}
                              {activeEntry.captureDatesExtra
                                ? ` (${activeEntry.captureDatesExtra})`
                                : ""}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Location</dt>
                            <dd className="text-right">
                              {activeEntry.captureLocation}
                            </dd>
                          </div>
                          {activeEntry.skyConditions && (
                            <div className="flex justify-between gap-2">
                              <dt className="text-slate-500">Sky</dt>
                              <dd className="text-right">
                                {activeEntry.skyConditions}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="glass-subtle rounded-2xl p-4">
                        <label className="block text-[11px] font-medium text-slate-300">
                          Moderation Note
                        </label>
                        <input
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                          placeholder="Optional note..."
                          className="mt-1.5 w-full rounded-lg border border-blue-200/15 bg-[#001233]/90 px-3 py-2 text-xs text-slate-100 focus:border-blue-300/45 focus:outline-none"
                        />

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() =>
                              void runAdminPatch(
                                {
                                  action: "moderate",
                                  id: activeEntry.id,
                                  status: "APPROVED",
                                  note: noteInput,
                                },
                                `Approved ${activeEntry.entryCode}.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>

                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() =>
                              void runAdminPatch(
                                {
                                  action: "moderate",
                                  id: activeEntry.id,
                                  status: "SHORTLISTED",
                                  note: noteInput,
                                },
                                `Shortlisted ${activeEntry.entryCode}.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/40 bg-blue-500/15 px-3.5 py-1.5 text-xs font-semibold text-blue-100 transition-colors hover:bg-blue-500/25 disabled:opacity-50"
                          >
                            <Award className="h-3.5 w-3.5" />
                            Shortlist
                          </button>

                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() =>
                              void runAdminPatch(
                                {
                                  action: "moderate",
                                  id: activeEntry.id,
                                  status: "DISQUALIFIED",
                                  note: noteInput,
                                },
                                `Disqualified ${activeEntry.entryCode}.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>

                          {activeEntry.status !== "PENDING_VERIFICATION" && (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                void runAdminPatch(
                                  {
                                    action: "moderate",
                                    id: activeEntry.id,
                                    status: "PENDING_VERIFICATION",
                                    note: noteInput,
                                  },
                                  `Unpublished ${activeEntry.entryCode}.`
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20 disabled:opacity-50"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              Unpublish
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Equipment & Processing Metadata */}
                  <div className="grid gap-4 border-t border-blue-200/10 pt-5 text-xs md:grid-cols-2">
                    <div className="glass-subtle rounded-2xl p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                        Equipment &amp; Acquisition
                      </p>
                      <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-slate-300">
                        <div className="col-span-2">
                          <dt className="text-slate-500">Camera / Phone</dt>
                          <dd className="font-mono text-white">
                            {activeEntry.cameraModel}
                          </dd>
                        </div>
                        {activeEntry.opticsModel && (
                          <div className="col-span-2">
                            <dt className="text-slate-500">Other Equipment</dt>
                            <dd className="whitespace-pre-wrap font-mono text-white">
                              {activeEntry.opticsModel}
                            </dd>
                          </div>
                        )}
                        <div className="col-span-2">
                          <dt className="text-slate-500">Acquisition Settings</dt>
                          <dd className="whitespace-pre-wrap font-mono text-blue-200">
                            {activeEntry.shutterExposure}
                          </dd>
                        </div>
                        {activeEntry.mountTracker && (
                          <div className="col-span-2">
                            <dt className="text-slate-500">
                              Special Methods / Mount
                            </dt>
                            <dd className="whitespace-pre-wrap font-mono">
                              {activeEntry.mountTracker}
                            </dd>
                          </div>
                        )}
                        {activeEntry.mobileSpecs && (
                          <div className="col-span-2">
                            <dt className="text-slate-500">Mobile Specs</dt>
                            <dd className="text-blue-100">
                              {activeEntry.mobileSpecs}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="glass-subtle rounded-2xl p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                        Processing Workflow
                      </p>
                      <p className="mt-2 font-medium text-white">
                        {activeEntry.processingSoftware || "Not provided"}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#B8CBE3]">
                        {activeEntry.processingNotes || "—"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass flex items-center justify-center rounded-3xl p-14 text-sm text-slate-400 lg:col-span-8">
                  Select a submission to review.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SITE MODE & ADMIN TESTING OVERRIDE */}
        {tab === "MODE" && (
          <div className="mx-auto max-w-[960px] space-y-6">
            <div className="glass rounded-3xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                    <Sliders className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      Website Mode
                    </h2>
                    <p className="font-mono text-[11px] text-blue-300">
                      Current: {activeModeLabel}
                    </p>
                  </div>
                </div>

                {siteMode !== null && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runAdminPatch(
                        { action: "mode", siteMode: null },
                        "Returned to automatic schedule."
                      )
                    }
                    className="glass-subtle rounded-full px-4 py-1.5 text-xs font-medium text-[#9FB5D1] transition-colors hover:border-blue-300/30 hover:text-white disabled:opacity-50"
                  >
                    Use Auto Schedule
                  </button>
                )}
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {SITE_MODES.map((mode) => {
                  const active = siteMode === mode.id;
                  const Icon = mode.icon;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={actionBusy}
                      onClick={() =>
                        void runAdminPatch(
                          { action: "mode", siteMode: mode.id },
                          `Website mode set to ${mode.label}.`
                        )
                      }
                      className={`flex items-start justify-between gap-4 rounded-2xl border p-5 text-left transition-colors duration-200 disabled:opacity-50 ${
                        active
                          ? "border-blue-300/50 bg-blue-500/15 text-white"
                          : "glass-subtle text-slate-200 hover:border-blue-300/25"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="icon-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-blue-200">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {mode.label}
                          </p>
                          <p className="mt-1 text-xs text-[#9FB5D1]">
                            {mode.summary}
                          </p>
                        </div>
                      </div>
                      {active && (
                        <span className="shrink-0 rounded-full bg-blue-400/20 px-2.5 py-0.5 font-mono text-[10px] text-blue-200">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Public Voting Control */}
            <div className="glass flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex items-start gap-3.5">
                <div
                  className={`icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    votingOpen ? "text-emerald-300" : "text-blue-200"
                  }`}
                >
                  <Heart className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-white">
                      Public Voting
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                        votingOpen
                          ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                          : "border-slate-500/30 bg-slate-500/10 text-slate-400"
                      }`}
                    >
                      {votingOpen ? "Voting Live" : "Voting Off"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    Public voting is off by default. Start voting to display
                    vote buttons and accept votes in the gallery and lightbox.
                  </p>
                </div>
              </div>

              {votingOpen ? (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    void runAdminPatch(
                      { action: "voting", votingOpen: false },
                      "Public voting stopped."
                    )
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-rose-400/40 bg-rose-500/15 px-5 py-2.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop Voting
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    void runAdminPatch(
                      { action: "voting", votingOpen: true },
                      "Public voting started."
                    )
                  }
                  className="cta-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Voting
                </button>
              )}
            </div>

            {/* Admin Submission Validation Override */}
            <div className="glass flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex items-start gap-3.5">
                <div className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-amber-200">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Submission Form Validation Override
                  </h2>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    Bypass image type, resolution, size, date, Drive link, and
                    quota checks on{" "}
                    <Link
                      href="/submit"
                      className="text-blue-300 hover:text-white"
                    >
                      /submit
                    </Link>{" "}
                    for admin testing.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleFormOverride}
                className={`shrink-0 rounded-full border px-5 py-2.5 text-xs font-semibold transition-colors ${
                  formOverride
                    ? "border-amber-300/50 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30"
                    : "glass-interactive text-white"
                }`}
              >
                {formOverride ? "Override ON" : "Enable Override"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
