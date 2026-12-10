"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Download,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { useLumina } from "@/lib/data/store";
import type { SubmissionStatus } from "@/lib/competition/constants";
import { JUDGING_RUBRIC } from "@/lib/competition/constants";
import { AuthPanel } from "@/components/auth/AuthPanel";
import type { JudgeMark } from "@/lib/data/types";

type AdminTab = "MODERATION" | "JUDGING" | "CMS";

export default function AdminPage() {
  const {
    user,
    authLoading,
    userRole,
    allSubmissions,
    moderateSubmission,
    judgeMarks,
    saveJudgeMark,
    webinars,
    updateWebinar,
    addAnnouncement,
    resultsPublished,
    setResultsPublished,
    getPrivateRawSignedUrl,
  } = useLumina();

  const [tab, setTab] = useState<AdminTab>("MODERATION");
  const [selectedId, setSelectedId] = useState<string>("");
  const [noteInput, setNoteInput] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Announcement draft
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annTag, setAnnTag] = useState<
    "SUBMISSIONS" | "WEBINARS" | "JUDGING" | "RESULTS" | "COMMUNITY"
  >("SUBMISSIONS");

  const activeEntry =
    allSubmissions.find((s) => s.id === selectedId) ?? allSubmissions[0];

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
        technicalQuality: 20,
        processingSkill: 18,
        compositionAesthetics: 18,
        difficultyExecution: 14,
        comments: "",
      }
    );
  }, [activeEntry?.id, judgeMarks]); // eslint-disable-line react-hooks/exhaustive-deps

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-4 py-28 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Verifying committee credentials...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 sm:px-6">
        <AuthPanel
          title="Committee & Judging Portal"
          subtitle="Sign in with an authorized Organizing Committee or Judging Panel account."
          redirectTo="/admin"
        />
      </div>
    );
  }

  const isStaff = userRole === "admin" || userRole === "judge";
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-28 sm:px-6">
        <div className="card-spotlight-hover rounded-3xl p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-amber-300" />
          <h1 className="mt-4 text-xl font-semibold text-white">
            Committee Access Required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
            Your account (<span className="font-mono text-blue-200">{user.email}</span>)
            currently has the <span className="font-mono text-white">competitor</span>{" "}
            role. Only users assigned <span className="font-mono text-white">admin</span>{" "}
            or <span className="font-mono text-white">judge</span> in{" "}
            <code className="font-mono text-blue-200">public.user_roles</code>{" "}
            can access this workbench.
          </p>
          <div className="glass-subtle mt-5 rounded-2xl p-4 text-left font-mono text-[11px] text-slate-300">
            <p className="text-[#7E98B8]">Your User UUID:</p>
            <p className="mt-1 break-all text-blue-200">{user.id}</p>
          </div>
        </div>
      </div>
    );
  }

  const handleOpenRaw = async () => {
    if (!activeEntry?.rawStoragePath) return;
    setFeedback(null);
    const signed = await getPrivateRawSignedUrl(activeEntry.rawStoragePath);
    if (signed) {
      window.open(signed, "_blank", "noopener,noreferrer");
    } else {
      setFeedback("Could not generate signed URL for private RAW file.");
    }
  };

  const handleModerate = async (status: SubmissionStatus) => {
    if (!activeEntry) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      await moderateSubmission(activeEntry.id, status, noteInput);
      setFeedback(`Updated ${activeEntry.entryCode} to ${status}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Moderation update failed.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveMark = async () => {
    if (!markDraft) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      await saveJudgeMark(markDraft);
      setFeedback("Judge marksheet saved.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not save marksheet.");
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Committee &amp; Judging Workbench
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as <span className="font-mono text-blue-200">{user.email}</span>{" "}
            ({userRole})
          </p>
        </div>

        <div className="glass-capsule inline-flex rounded-full p-1">
          {(
            [
              { id: "MODERATION", label: "Verification" },
              { id: "JUDGING", label: "100-Pt Rubric" },
              ...(userRole === "admin"
                ? [{ id: "CMS" as const, label: "Updates & Webinars" }]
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
                  : "text-[#749DC8] hover:text-[#F1F7F9]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="mt-5 rounded-2xl border border-blue-300/30 bg-blue-500/10 px-4 py-3 text-xs text-blue-100">
          {feedback}
        </div>
      )}

      {/* Tab 1: Moderation & RAW Verification */}
      {tab === "MODERATION" && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="card-spotlight-hover max-h-[70vh] overflow-y-auto rounded-2xl p-4 lg:col-span-4">
            <h2 className="px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Submissions ({allSubmissions.length})
            </h2>
            {allSubmissions.length === 0 ? (
              <p className="px-2 py-8 text-center text-xs text-slate-400">
                No competitor submissions received yet.
              </p>
            ) : (
              <div className="space-y-2">
                {allSubmissions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full rounded-xl p-3 text-left transition-colors ${
                      activeEntry?.id === item.id
                        ? "border border-blue-300/45 bg-blue-500/15"
                        : "glass-subtle hover:border-blue-300/25"
                    }`}
                  >
                    <p className="truncate text-sm font-medium text-slate-100">
                      {item.title}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono">{item.entryCode}</span>
                      <span>{item.status}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeEntry && (
            <div className="card-spotlight-hover rounded-2xl p-6 sm:p-8 lg:col-span-8">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs text-slate-400">
                    Processed Exhibition Image
                  </p>
                  <img
                    src={activeEntry.imageUrl}
                    alt={activeEntry.title}
                    className="aspect-[4/3] w-full rounded-xl bg-[#030816] object-contain"
                  />
                </div>

                <div className="glass-subtle flex flex-col justify-between rounded-xl p-5 text-xs">
                  <div>
                    <div className="flex items-center gap-2 text-blue-200">
                      <ShieldCheck className="h-4 w-4" />
                      <span className="font-medium">
                        Private RAW Verification File
                      </span>
                    </div>
                    <p className="mt-3 break-all font-mono text-slate-200">
                      {activeEntry.rawFileName || "Not attached"}
                    </p>
                    {activeEntry.rawStoragePath && (
                      <button
                        type="button"
                        onClick={() => void handleOpenRaw()}
                        className="glass-interactive mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-blue-200 hover:text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Open Private RAW (5m Signed Link)
                      </button>
                    )}

                    <dl className="mt-5 space-y-2 border-t border-blue-200/15 pt-4 text-slate-300">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Photographer</dt>
                        <dd>{activeEntry.photographerName}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Capture Date</dt>
                        <dd className="font-mono">{activeEntry.captureDate}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Camera</dt>
                        <dd className="font-mono">{activeEntry.cameraModel}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Exposure</dt>
                        <dd className="font-mono">
                          {activeEntry.shutterExposure}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {userRole === "admin" && (
                    <div className="mt-5 border-t border-blue-200/15 pt-4">
                      <label className="block text-[11px] text-slate-400">
                        Moderation Note
                      </label>
                      <input
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Optional verification feedback..."
                        className="glass-subtle mt-1.5 w-full rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                      />

                      <div className="mt-3 flex flex-wrap gap-2">
                        {(
                          [
                            { status: "APPROVED", label: "Approve", icon: Check },
                            {
                              status: "SHORTLISTED",
                              label: "Shortlist",
                              icon: Check,
                            },
                            {
                              status: "DISQUALIFIED",
                              label: "Disqualify",
                              icon: X,
                            },
                          ] as {
                            status: SubmissionStatus;
                            label: string;
                            icon: typeof Check;
                          }[]
                        ).map((action) => (
                          <button
                            key={action.status}
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleModerate(action.status)}
                            className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium disabled:opacity-50 ${
                              action.status === "DISQUALIFIED"
                                ? "border-red-400/35 bg-red-500/15 text-red-200"
                                : "border-blue-300/40 bg-blue-500/20 text-blue-200"
                            }`}
                          >
                            <action.icon className="h-3 w-3" />
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 100-Point Judging */}
      {tab === "JUDGING" && (
        <div className="mt-8">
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
              </div>

              <div className="card-spotlight-hover rounded-2xl p-6 sm:p-8 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-blue-200/15 pb-4">
                  <h3 className="text-lg font-semibold text-slate-100">
                    100-Point Rubric Scorecard
                  </h3>
                  <span className="font-mono text-2xl font-bold tabular-nums text-blue-200">
                    {markDraft.technicalQuality +
                      markDraft.processingSkill +
                      markDraft.compositionAesthetics +
                      markDraft.difficultyExecution}{" "}
                    / 100
                  </span>
                </div>

                <div className="mt-6 space-y-5">
                  {(
                    [
                      ["technicalQuality", JUDGING_RUBRIC[0]],
                      ["processingSkill", JUDGING_RUBRIC[1]],
                      ["compositionAesthetics", JUDGING_RUBRIC[2]],
                      ["difficultyExecution", JUDGING_RUBRIC[3]],
                    ] as const
                  ).map(([field, meta]) => (
                    <div key={field}>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-200">
                          {meta.title}
                        </span>
                        <span className="font-mono text-blue-300">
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
                    onClick={() => void handleSaveMark()}
                    className="cta-primary rounded-full px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    Save Judge Marksheet
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Announcements, Webinars & Results Toggle */}
      {tab === "CMS" && userRole === "admin" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="card-spotlight-hover space-y-5 rounded-2xl p-7">
            <h2 className="text-lg font-semibold text-slate-100">
              Publish Homepage Update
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
                  setActionBusy(true);
                  try {
                    await addAnnouncement({
                      title: annTitle.trim(),
                      body: annBody.trim(),
                      tag: annTag,
                      isPinned: false,
                    });
                    setAnnTitle("");
                    setAnnBody("");
                    setFeedback("Announcement published.");
                  } finally {
                    setActionBusy(false);
                  }
                }}
                className="cta-primary rounded-full px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                Publish Update
              </button>
            </div>

            <div className="border-t border-blue-200/15 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    Winners Announcement Visibility
                  </p>
                  <p className="text-xs text-slate-400">
                    Toggle Jan 8 official results visibility across the portal.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={async () => {
                    setActionBusy(true);
                    try {
                      await setResultsPublished(!resultsPublished);
                      setFeedback(
                        !resultsPublished
                          ? "Results set to published."
                          : "Results override cleared."
                      );
                    } finally {
                      setActionBusy(false);
                    }
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-medium ${
                    resultsPublished
                      ? "border border-emerald-400/40 bg-emerald-400/20 text-emerald-300"
                      : "glass-interactive text-slate-200"
                  }`}
                >
                  {resultsPublished ? "Published" : "Publish Results"}
                </button>
              </div>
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
                      void updateWebinar(w.id, {
                        status: e.target.value as typeof w.status,
                      })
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
                    void updateWebinar(w.id, { zoomUrl: e.target.value.trim() })
                  }
                  placeholder="Paste official Zoom Join URL (saves on blur)"
                  className="w-full rounded-lg border border-blue-200/15 bg-[#001233]/80 px-3 py-1.5 font-mono text-xs text-slate-300"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
