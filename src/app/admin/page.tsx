"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  HardDrive,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  X,
} from "lucide-react";
import {
  JUDGING_RUBRIC,
  OPEN_CATEGORIES,
  type SubmissionStatus,
} from "@/lib/competition/constants";
import type { CompetitionPhase } from "@/lib/competition/phase";
import type {
  AnnouncementItem,
  GallerySubmission,
  JudgeMark,
  WebinarItem,
} from "@/lib/data/types";
import { useLumina } from "@/lib/data/store";

type AdminTab = "MODERATION" | "JUDGING" | "CONTROLS";
type QueueFilter =
  | "PENDING_VERIFICATION"
  | "ALL"
  | "APPROVED"
  | "SHORTLISTED"
  | "DISQUALIFIED"
  | "WITHDRAWN";

interface AdminSessionInfo {
  email: string;
  role: "admin" | "judge";
  mode: "cookie" | "supabase";
}

const PHASE_OPTIONS: { value: "" | CompetitionPhase; label: string; hint: string }[] = [
  { value: "", label: "Auto (Live Schedule)", hint: "Follows official Dec 14 – Dec 31 schedule automatically" },
  { value: "PRE_LAUNCH", label: "Pre-Launch", hint: "Before submissions open" },
  { value: "SUBMISSIONS_OPEN", label: "Submissions Open (Test Mode)", hint: "Allows creating & editing submissions right now" },
  { value: "CLOSING_SOON", label: "Closing Soon", hint: "Final submission window warning + accepts entries" },
  { value: "VOTING_AND_JUDGING", label: "Voting & Judging", hint: "Locks submissions, enables public voting period" },
  { value: "RESULTS_AWAITING", label: "Results Awaiting", hint: "Evaluation complete, awaiting announcement" },
  { value: "RESULTS_PUBLISHED", label: "Results Published", hint: "Displays published awards & winners in gallery" },
  { value: "ARCHIVED", label: "Archived", hint: "Post-event exhibition archive" },
];

const STATUS_BADGES: Record<SubmissionStatus, string> = {
  PENDING_VERIFICATION: "border-amber-400/35 bg-amber-400/15 text-amber-200",
  APPROVED: "border-emerald-400/35 bg-emerald-400/15 text-emerald-200",
  SHORTLISTED: "border-blue-300/45 bg-blue-500/20 text-blue-100",
  DISQUALIFIED: "border-rose-400/35 bg-rose-500/15 text-rose-200",
  WITHDRAWN: "border-slate-500/30 bg-slate-500/15 text-slate-400",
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
  const [envAdminConfigured, setEnvAdminConfigured] = useState(false);

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Admin Data
  const [loadingData, setLoadingData] = useState(false);
  const [allSubmissions, setAllSubmissions] = useState<GallerySubmission[]>([]);
  const [judgeMarks, setJudgeMarks] = useState<Record<string, JudgeMark>>({});
  const [phaseOverride, setPhaseOverride] = useState<CompetitionPhase | null>(
    null
  );
  const [webinars, setWebinars] = useState<WebinarItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  // UI State
  const [tab, setTab] = useState<AdminTab>("MODERATION");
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

  // Announcement draft
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annTag, setAnnTag] = useState<
    "SUBMISSIONS" | "WEBINARS" | "JUDGING" | "RESULTS" | "COMMUNITY"
  >("SUBMISSIONS");

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/submissions", {
        cache: "no-store",
      });
      if (res.status === 401) {
        setAdminSession(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || "Failed to load admin submissions.",
        });
        return;
      }
      setAdminSession(data.session);
      setAllSubmissions(data.submissions ?? []);
      setJudgeMarks(data.judgeMarks ?? {});
      setPhaseOverride(data.phaseOverride ?? null);
      setWebinars(data.webinars ?? []);
      setAnnouncements(data.announcements ?? []);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Network error loading data.",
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
        setEnvAdminConfigured(Boolean(data.envAdminConfigured));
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
      const data = await res.json();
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
      setLoginError(
        err instanceof Error ? err.message : "Unable to reach admin auth API."
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    if (adminSession?.mode === "supabase") {
      await signOutSupabase();
    }
    setAdminSession(null);
    setAllSubmissions([]);
    setJudgeMarks({});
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

  const [markDraft, setMarkDraft] = useState<JudgeMark | null>(null);

  useEffect(() => {
    if (!activeEntry) {
      setMarkDraft(null);
      return;
    }
    setSelectedId(activeEntry.id);
    setNoteInput(activeEntry.moderationNote ?? "");
    setMarkDraft(
      judgeMarks[activeEntry.id] ?? {
        submissionId: activeEntry.id,
        technicalQuality: 18,
        processingSkill: 18,
        compositionAesthetics: 14,
        scientificValue: 10,
        workflowAuthenticity: 11,
        comments: "",
      }
    );
  }, [activeEntry?.id, judgeMarks]); // eslint-disable-line react-hooks/exhaustive-deps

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
      const data = await res.json();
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

  const handleOpenLegacyRaw = async () => {
    if (!activeEntry?.rawStoragePath) return;
    setActionBusy(true);
    try {
      const res = await fetch("/api/admin/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "raw_url",
          storagePath: activeEntry.rawStoragePath,
        }),
      });
      const data = await res.json();
      if (res.ok && data.signedUrl) {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      } else {
        setFeedback({
          type: "err",
          text: data.error || "Could not generate signed URL for RAW file.",
        });
      }
    } finally {
      setActionBusy(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-32 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Verifying admin session...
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
          <div className="card-spotlight-hover rounded-3xl p-7 sm:p-9">
            <div className="text-center">
              <div className="icon-glass mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-blue-200">
                <Lock className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
                Admin Mode Sign In
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                Sign in with an authorized Organizing Committee / Judging Panel
                account to verify submissions, approve gallery entries, and test
                competition phases.
              </p>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@sedsjuniors.org"
                  className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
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
                  className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                />
              </div>

              {loginError && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-200">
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
                    Authenticating...
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5" />
                    Enter Admin Mode
                  </>
                )}
              </button>
            </form>

            {!envAdminConfigured && (
              <p className="mt-5 border-t border-blue-200/10 pt-4 text-center text-[11px] leading-relaxed text-[#7E98B8]">
                Sign in with a Supabase account assigned{" "}
                <code className="font-mono text-blue-200">admin</code> or{" "}
                <code className="font-mono text-blue-200">judge</code> in{" "}
                <code className="font-mono text-blue-200">public.user_roles</code>
                , or configure <code className="font-mono">ADMIN_EMAIL</code> /{" "}
                <code className="font-mono">ADMIN_PASSWORD</code> in{" "}
                <code className="font-mono">.env.local</code>.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = adminSession.role === "admin";
  const rubricTotal = markDraft
    ? markDraft.technicalQuality +
      markDraft.processingSkill +
      markDraft.compositionAesthetics +
      markDraft.scientificValue +
      markDraft.workflowAuthenticity
    : 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-500/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-blue-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Mode · {adminSession.role}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Moderation, Judging &amp; Portal Controls
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as{" "}
            <span className="font-mono text-blue-200">{adminSession.email}</span>
            {" · "}
            Phase Override:{" "}
            <span className="font-mono text-white">
              {phaseOverride ?? "Auto (Live Schedule)"}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="glass-capsule inline-flex rounded-full p-1">
            {(
              [
                {
                  id: "MODERATION",
                  label: `Verification (${stats.pending})`,
                },
                { id: "JUDGING", label: "Judging Rubric" },
                ...(isAdmin
                  ? [{ id: "CONTROLS" as const, label: "Portal Controls" }]
                  : []),
              ] as { id: AdminTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  tab === item.id
                    ? "glass-pill-active text-[#F1F7F9]"
                    : "text-[#8FA8C8] hover:text-[#F1F7F9]"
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
            aria-label="Refresh submissions"
            className="glass-capsule flex h-9 w-9 items-center justify-center rounded-full text-slate-200 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="glass-capsule inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-rose-200 hover:border-rose-400/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            Exit Admin
          </button>
        </div>
      </div>

      {/* Live KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="glass-subtle rounded-2xl px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
            Pending Review
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-200">
            {stats.pending}
          </p>
        </div>
        <div className="glass-subtle rounded-2xl px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
            Approved (Gallery)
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
            Young Active
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">
            {stats.young}
          </p>
        </div>
        <div className="glass-subtle rounded-2xl px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#8FA8C8]">
            Open Active
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">
            {stats.open}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-5 rounded-2xl border px-4 py-3 text-xs ${
            feedback.type === "err"
              ? "border-rose-400/35 bg-rose-500/10 text-rose-200"
              : "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: MODERATION & ANTI-ABUSE GALLERY VERIFICATION */}
      {tab === "MODERATION" && (
        <div className="mt-6 space-y-4">
          <div className="glass-subtle flex flex-col justify-between gap-3 rounded-2xl p-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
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
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    queueFilter === f.id
                      ? "glass-pill-active text-white"
                      : "border border-blue-200/15 bg-[#001845]/50 text-[#9FB5D1] hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "YOUNG", "OPEN"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTrackFilter(t)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    trackFilter === t
                      ? "border border-blue-300/45 bg-blue-500/20 text-white"
                      : "border border-blue-200/15 text-slate-400 hover:text-white"
                  }`}
                >
                  {t === "ALL" ? "All Tracks" : t}
                </button>
              ))}

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8FA8C8]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search code, title, name..."
                  className="w-full rounded-full border border-blue-200/15 bg-[#001233] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-[#8FA8C8] focus:border-blue-300/50 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-300/20 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-100">
            <strong>Gallery Protection Active:</strong> All newly submitted or
            competitor-edited photographs start as{" "}
            <span className="font-mono text-amber-200">
              PENDING_VERIFICATION
            </span>{" "}
            and remain hidden from{" "}
            <Link href="/gallery" className="underline hover:text-white">
              /gallery
            </Link>{" "}
            until an Admin verifies the image &amp; Google Drive raw proof and
            clicks <strong>Approve for Gallery</strong> or{" "}
            <strong>Shortlist</strong>.
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Queue List */}
            <div className="card-spotlight-hover max-h-[75vh] overflow-y-auto rounded-2xl p-4 lg:col-span-4">
              <h2 className="px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Queue ({filteredQueue.length})
              </h2>
              {filteredQueue.length === 0 ? (
                <p className="px-2 py-10 text-center text-xs text-slate-400">
                  No submissions match this filter.
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredQueue.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full rounded-xl p-3 text-left transition-colors ${
                        activeEntry?.id === item.id
                          ? "border border-blue-300/50 bg-blue-500/15"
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

            {/* Detailed Verification & Moderation Inspector */}
            {activeEntry ? (
              <div className="card-spotlight-hover space-y-6 rounded-2xl p-6 sm:p-8 lg:col-span-8">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-blue-200/15 pb-4">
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

                  {/* Special Award Opt-In Flags */}
                  <div className="flex flex-wrap gap-1.5">
                    {activeEntry.mostPopularOptIn && (
                      <span className="rounded-full border border-blue-300/35 bg-blue-500/15 px-2.5 py-1 text-[10px] font-medium text-blue-200">
                        Most Popular
                      </span>
                    )}
                    {activeEntry.isMobileCapture && (
                      <span className="rounded-full border border-blue-300/35 bg-blue-500/15 px-2.5 py-1 text-[10px] font-medium text-blue-200">
                        Best Mobile
                      </span>
                    )}
                    {activeEntry.astroprocessorOptIn && (
                      <span className="rounded-full border border-blue-300/35 bg-blue-500/15 px-2.5 py-1 text-[10px] font-medium text-blue-200">
                        Best Astroprocessor
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  {/* Image & File Spec Check */}
                  <div className="space-y-3">
                    <div className="overflow-hidden rounded-xl bg-[#020611]">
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
                      <a
                        href={activeEntry.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-300 hover:text-white"
                      >
                        Full Image
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    {activeEntry.description && (
                      <div className="glass-subtle rounded-xl p-4 text-xs leading-relaxed text-[#B8CBE3]">
                        <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-blue-300">
                          Subject Description
                        </p>
                        {activeEntry.description}
                      </div>
                    )}
                  </div>

                  {/* Raw Proof & Moderation Controls */}
                  <div className="flex flex-col justify-between gap-4">
                    <div className="glass-subtle rounded-xl p-4 text-xs">
                      <div className="flex items-center gap-2 text-blue-200">
                        <HardDrive className="h-4 w-4" />
                        <span className="font-semibold">
                          Raw Data &amp; Verification Proof
                        </span>
                      </div>

                      {activeEntry.rawDriveUrl ? (
                        <div className="mt-3 space-y-2">
                          <p className="break-all font-mono text-[11px] text-slate-300">
                            {activeEntry.rawDriveUrl}
                          </p>
                          <a
                            href={activeEntry.rawDriveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cta-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                          >
                            Open Google Drive Proof
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ) : activeEntry.rawStoragePath ? (
                        <div className="mt-3 space-y-2">
                          <p className="break-all font-mono text-[11px] text-slate-300">
                            {activeEntry.rawFileName}
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleOpenLegacyRaw()}
                            className="glass-interactive inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-blue-200 hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Open Legacy Private RAW (5m Link)
                          </button>
                        </div>
                      ) : (
                        <p className="mt-2 flex items-center gap-1.5 text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          No verification link or RAW file attached
                        </p>
                      )}
                    </div>

                    {/* Competitor Contact & Location */}
                    <div className="glass-subtle rounded-xl p-4 text-xs">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                        Competitor &amp; Capture
                      </p>
                      <dl className="mt-2.5 space-y-1.5 text-slate-300">
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Photographer</dt>
                          <dd className="text-right text-white">
                            {activeEntry.photographerName}
                          </dd>
                        </div>
                        {activeEntry.photographerEmail && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Email / Phone</dt>
                            <dd className="truncate text-right font-mono text-[11px]">
                              {activeEntry.photographerEmail}
                              {activeEntry.photographerPhone
                                ? ` · ${activeEntry.photographerPhone}`
                                : ""}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Affiliation</dt>
                          <dd className="text-right">
                            {activeEntry.affiliation} ({activeEntry.district})
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Capture Date(s)</dt>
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
                            <dt className="text-slate-500">Sky Conditions</dt>
                            <dd className="text-right">
                              {activeEntry.skyConditions}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    {/* Moderation Actions */}
                    {isAdmin && (
                      <div className="glass-subtle rounded-xl p-4">
                        <label className="block text-[11px] font-medium text-slate-300">
                          Moderation Note (Shown to competitor on dashboard)
                        </label>
                        <input
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                          placeholder="e.g., Raw data verified / Rejected: non-astronomy image or watermark detected"
                          className="mt-1.5 w-full rounded-lg border border-blue-200/15 bg-[#001233]/90 px-3 py-2 text-xs text-slate-100 focus:border-blue-300/50 focus:outline-none"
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
                                `Approved ${activeEntry.entryCode} — now visible in public Gallery.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve for Gallery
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
                                `Shortlisted ${activeEntry.entryCode} — visible in Gallery & Shortlisted.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/45 bg-blue-500/20 px-3.5 py-1.5 text-xs font-semibold text-blue-100 hover:bg-blue-500/30 disabled:opacity-50"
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
                                `Disqualified ${activeEntry.entryCode} — hidden from public Gallery.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject / Disqualify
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
                                  `Moved ${activeEntry.entryCode} back to Pending Verification (removed from Gallery).`
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-400/25 disabled:opacity-50"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              Unpublish
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Full Equipment, Acquisition, Stacking & Processing Workflow */}
                <div className="grid gap-4 border-t border-blue-200/15 pt-5 text-xs md:grid-cols-2">
                  <div className="glass-subtle rounded-xl p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                      Equipment &amp; Acquisition Settings
                    </p>
                    <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-slate-300">
                      <div>
                        <dt className="text-slate-500">Camera / Phone</dt>
                        <dd className="font-mono text-white">
                          {activeEntry.cameraModel}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">OTA / Lens</dt>
                        <dd className="font-mono text-white">
                          {activeEntry.opticsModel}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Mount</dt>
                        <dd className="font-mono">
                          {activeEntry.mountTracker || "Fixed Tripod"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Focal / Aperture</dt>
                        <dd className="font-mono">
                          {activeEntry.focalLengthMm} · {activeEntry.apertureF}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">ISO / Single Exp.</dt>
                        <dd className="font-mono">
                          {activeEntry.iso} · {activeEntry.shutterExposure}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Total Integration</dt>
                        <dd className="font-mono text-blue-200">
                          {activeEntry.totalIntegrationTime ||
                            activeEntry.shutterExposure}
                        </dd>
                      </div>
                      {(activeEntry.guideScope || activeEntry.guideCamera) && (
                        <div className="col-span-2">
                          <dt className="text-slate-500">Guiding</dt>
                          <dd className="font-mono">
                            {[activeEntry.guideScope, activeEntry.guideCamera]
                              .filter(Boolean)
                              .join(" / ")}
                          </dd>
                        </div>
                      )}
                      {activeEntry.mobileSpecs && (
                        <div className="col-span-2">
                          <dt className="text-slate-500">
                            Mobile Device Specifications
                          </dt>
                          <dd className="text-blue-100">
                            {activeEntry.mobileSpecs}
                          </dd>
                        </div>
                      )}
                      {activeEntry.isStacked && (
                        <div className="col-span-2 border-t border-blue-200/10 pt-2">
                          <dt className="text-slate-500">Stacking Subframes</dt>
                          <dd className="mt-0.5 font-mono text-blue-200">
                            Lights: {activeEntry.lightsCount || "0"} · Darks:{" "}
                            {activeEntry.darksCount || "0"} · Biases:{" "}
                            {activeEntry.biasesCount || "0"} · Flats:{" "}
                            {activeEntry.flatsCount || "0"} · Dark Flats:{" "}
                            {activeEntry.darkFlatsCount || "0"}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="glass-subtle rounded-xl p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                      Processing Workflow
                    </p>
                    <p className="mt-2 font-medium text-white">
                      Software: {activeEntry.processingSoftware}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#B8CBE3]">
                      {activeEntry.processingNotes || "No workflow notes provided."}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card-spotlight-hover flex items-center justify-center rounded-2xl p-14 text-sm text-slate-400 lg:col-span-8">
                Select a submission from the queue to inspect and verify.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 5-AREA OFFICIAL JUDGING RUBRIC */}
      {tab === "JUDGING" && (
        <div className="mt-8 space-y-6">
          <div className="glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <label className="text-xs font-medium text-slate-300">
              Select Entry to Evaluate:
            </label>
            <select
              value={activeEntry?.id ?? ""}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-xl border border-blue-200/20 bg-[#001845] px-4 py-2 text-xs text-white focus:outline-none sm:min-w-[340px]"
            >
              {allSubmissions
                .filter((s) => s.status !== "WITHDRAWN")
                .map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#001845]">
                    [{s.status}] {s.entryCode} — {s.title} ({s.photographerName})
                  </option>
                ))}
            </select>
          </div>

          {!activeEntry || !markDraft ? (
            <div className="card-spotlight-hover rounded-2xl p-12 text-center text-sm text-slate-400">
              No submissions available to score yet.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="card-spotlight-hover rounded-2xl p-6 lg:col-span-5">
                <img
                  src={activeEntry.imageUrl}
                  alt={activeEntry.title}
                  className="aspect-[4/3] w-full rounded-xl bg-[#030816] object-contain"
                />
                <h2 className="mt-4 text-lg font-semibold text-slate-100">
                  {activeEntry.title}
                </h2>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  {activeEntry.entryCode} · {activeEntry.photographerName}
                </p>
                {activeEntry.rawDriveUrl && (
                  <a
                    href={activeEntry.rawDriveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-interactive mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-blue-200"
                  >
                    Inspect Raw Data on Drive
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="card-spotlight-hover rounded-2xl p-6 sm:p-8 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-blue-200/15 pb-4">
                  <h3 className="text-lg font-semibold text-slate-100">
                    Official 5-Area Judging Scorecard
                  </h3>
                  <span className="font-mono text-2xl font-bold tabular-nums text-blue-200">
                    {rubricTotal} / 100
                  </span>
                </div>

                <div className="mt-6 space-y-5">
                  {(
                    [
                      ["technicalQuality", JUDGING_RUBRIC[0]],
                      ["processingSkill", JUDGING_RUBRIC[1]],
                      ["compositionAesthetics", JUDGING_RUBRIC[2]],
                      ["scientificValue", JUDGING_RUBRIC[3]],
                      ["workflowAuthenticity", JUDGING_RUBRIC[4]],
                    ] as const
                  ).map(([field, meta]) => (
                    <div key={field}>
                      <div className="flex justify-between text-xs">
                        <div>
                          <span className="font-medium text-slate-200">
                            {meta.title}
                          </span>
                          <p className="mt-0.5 text-[11px] text-[#7E98B8]">
                            {meta.focus}
                          </p>
                        </div>
                        <span className="shrink-0 pl-4 font-mono text-blue-300">
                          {markDraft[field]} / {meta.maxPoints}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={meta.maxPoints}
                        value={markDraft[field]}
                        onChange={(e) =>
                          setMarkDraft((prev) =>
                            prev
                              ? { ...prev, [field]: Number(e.target.value) }
                              : prev
                          )
                        }
                        className="mt-2 w-full accent-blue-300"
                      />
                    </div>
                  ))}

                  <div>
                    <label className="block text-xs text-slate-300">
                      Judge Feedback (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={markDraft.comments}
                      onChange={(e) =>
                        setMarkDraft((prev) =>
                          prev ? { ...prev, comments: e.target.value } : prev
                        )
                      }
                      className="glass-subtle mt-1.5 w-full rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runAdminPatch(
                        { action: "score", mark: markDraft },
                        `Saved marksheet (${rubricTotal}/100) for ${activeEntry.entryCode}.`
                      )
                    }
                    className="cta-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Judge Marksheet
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PORTAL CONTROLS, PHASE OVERRIDE & CMS */}
      {tab === "CONTROLS" && isAdmin && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* Phase Override for Feature Testing */}
          <div className="card-spotlight-hover space-y-5 rounded-2xl p-7">
            <div className="flex items-center gap-2.5">
              <Sliders className="h-5 w-5 text-blue-300" />
              <h2 className="text-lg font-semibold text-slate-100">
                Competition Phase Override (Testing &amp; Operations)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[#9FB5D1]">
              Override the live competition phase to test submission intake,
              editing, voting, or results visibility at any time. Select{" "}
              <strong className="text-white">
                Submissions Open (Test Mode)
              </strong>{" "}
              to test creating/editing submissions immediately before December
              14, 2026, and switch back to{" "}
              <strong className="text-white">Auto (Live Schedule)</strong>{" "}
              before launch.
            </p>

            <div className="space-y-2">
              {PHASE_OPTIONS.map((opt) => {
                const active = (phaseOverride ?? "") === opt.value;
                return (
                  <button
                    key={opt.value || "AUTO"}
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runAdminPatch(
                        {
                          action: "phase",
                          phaseOverride: opt.value || null,
                        },
                        `Competition phase set to: ${opt.label}.`
                      )
                    }
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs transition-colors disabled:opacity-50 ${
                      active
                        ? "border-blue-300/55 bg-blue-500/20 text-white"
                        : "glass-subtle text-slate-300 hover:border-blue-300/30"
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{opt.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#8FA8C8]">
                        {opt.hint}
                      </p>
                    </div>
                    {active && (
                      <span className="rounded-full bg-blue-400/25 px-2.5 py-0.5 font-mono text-[10px] text-blue-200">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Announcements & Webinars */}
          <div className="space-y-6">
            <div className="card-spotlight-hover space-y-4 rounded-2xl p-7">
              <h2 className="text-lg font-semibold text-slate-100">
                Publish Announcement ({announcements.length})
              </h2>
              <input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Update headline"
                className="glass-subtle w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
              />
              <textarea
                rows={3}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Announcement details..."
                className="glass-subtle w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-4">
                <select
                  value={annTag}
                  onChange={(e) => setAnnTag(e.target.value as typeof annTag)}
                  className="glass-subtle rounded-xl px-3.5 py-2 text-xs text-slate-200"
                >
                  <option value="SUBMISSIONS" className="bg-[#001845]">
                    Submissions
                  </option>
                  <option value="WEBINARS" className="bg-[#001845]">
                    Webinars
                  </option>
                  <option value="JUDGING" className="bg-[#001845]">
                    Judging
                  </option>
                  <option value="RESULTS" className="bg-[#001845]">
                    Results
                  </option>
                </select>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={async () => {
                    if (!annTitle.trim() || !annBody.trim()) return;
                    const res = await runAdminPatch(
                      {
                        action: "announcement",
                        title: annTitle.trim(),
                        body: annBody.trim(),
                        tag: annTag,
                        isPinned: false,
                      },
                      "Announcement published."
                    );
                    if (res) {
                      setAnnTitle("");
                      setAnnBody("");
                    }
                  }}
                  className="cta-primary rounded-full px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
                >
                  Publish Update
                </button>
              </div>
            </div>

            <div className="card-spotlight-hover space-y-4 rounded-2xl p-7">
              <h2 className="text-lg font-semibold text-slate-100">
                Webinar Status &amp; Zoom Links
              </h2>
              {webinars.map((w) => (
                <div
                  key={w.id}
                  className="glass-subtle space-y-2.5 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-100">
                      {w.moduleCode}: {w.title}
                    </p>
                    <select
                      value={w.status}
                      onChange={(e) =>
                        void runAdminPatch(
                          {
                            action: "webinar",
                            id: w.id,
                            patch: { status: e.target.value },
                          },
                          `Updated ${w.moduleCode} status.`
                        )
                      }
                      className="rounded-lg bg-[#001845] px-2.5 py-1 text-xs text-blue-200"
                    >
                      <option value="UPCOMING">Upcoming</option>
                      <option value="LIVE">Live Now</option>
                      <option value="RECORDED">Recorded</option>
                    </select>
                  </div>
                  <input
                    defaultValue={w.zoomUrl ?? ""}
                    onBlur={(e) =>
                      void runAdminPatch(
                        {
                          action: "webinar",
                          id: w.id,
                          patch: { zoomUrl: e.target.value.trim() },
                        },
                        `Saved Zoom URL for ${w.moduleCode}.`
                      )
                    }
                    placeholder="Paste official Zoom Join URL (saves on blur)"
                    className="w-full rounded-lg border border-blue-200/15 bg-[#001233]/80 px-3 py-1.5 font-mono text-xs text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
