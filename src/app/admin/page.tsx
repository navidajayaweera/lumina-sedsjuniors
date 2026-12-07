"use client";

import React, { useState } from "react";
import { Check, Lock, ShieldCheck, X } from "lucide-react";
import { useLumina } from "@/lib/data/store";
import type { SubmissionStatus } from "@/lib/competition/constants";
import { JUDGING_RUBRIC } from "@/lib/competition/constants";

type AdminTab = "MODERATION" | "JUDGING" | "CMS";

export default function AdminPage() {
  const {
    submissions,
    moderateSubmission,
    judgeMarks,
    saveJudgeMark,
    webinars,
    updateWebinar,
    addAnnouncement,
    resultsPublished,
    setResultsPublished,
  } = useLumina();

  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState<AdminTab>("MODERATION");
  const [selectedId, setSelectedId] = useState<string>(
    submissions[0]?.id ?? ""
  );
  const [noteInput, setNoteInput] = useState("");

  // Announcement draft
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annTag, setAnnTag] = useState<
    "SUBMISSIONS" | "WEBINARS" | "JUDGING" | "RESULTS" | "COMMUNITY"
  >("SUBMISSIONS");

  const activeEntry =
    submissions.find((s) => s.id === selectedId) ?? submissions[0];

  const existingMark = activeEntry
    ? judgeMarks[activeEntry.id] ?? {
        submissionId: activeEntry.id,
        technicalQuality: 24,
        processingSkill: 20,
        compositionAesthetics: 21,
        difficultyExecution: 16,
        comments: "",
      }
    : null;

  const [markDraft, setMarkDraft] = useState(existingMark);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === "lumina26-admin") {
      setUnlocked(true);
      setAuthError("");
    } else {
      setAuthError("Invalid committee passcode.");
    }
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-28 sm:px-6">
        <div className="glass rounded-3xl p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-blue-300" />
          <h1 className="mt-4 text-xl font-semibold text-slate-50">
            Committee Portal
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            Preview passcode: <span className="font-mono text-blue-200">lumina26-admin</span>
          </p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-3 text-left">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Committee passcode"
              className="glass-subtle w-full rounded-full px-5 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
            />
            {authError && <p className="text-xs text-rose-300">{authError}</p>}
            <button
              type="submit"
              className="cta-primary w-full rounded-full py-2.5 text-xs font-semibold"
            >
              Unlock
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Committee &amp; Judging Workbench
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Verify RAW integrity, score entries against the 100-point rubric,
            and manage live updates.
          </p>
        </div>

        <div className="glass-capsule inline-flex rounded-full p-1">
          {(
            [
              { id: "MODERATION", label: "Verification" },
              { id: "JUDGING", label: "100-Pt Rubric" },
              { id: "CMS", label: "Updates & Webinars" },
            ] as const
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

      {/* Tab 1: Moderation & RAW Verification */}
      {tab === "MODERATION" && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="glass max-h-[70vh] overflow-y-auto rounded-2xl p-4 lg:col-span-4">
            <h2 className="px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Submissions ({submissions.length})
            </h2>
            <div className="space-y-2">
              {submissions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setNoteInput(item.moderationNote ?? "");
                    setMarkDraft(
                      judgeMarks[item.id] ?? {
                        submissionId: item.id,
                        technicalQuality: 24,
                        processingSkill: 20,
                        compositionAesthetics: 21,
                        difficultyExecution: 16,
                        comments: "",
                      }
                    );
                  }}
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
          </div>

          {activeEntry && (
            <div className="glass rounded-2xl p-6 sm:p-8 lg:col-span-8">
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
                    <p className="mt-3 font-mono text-slate-200">
                      {activeEntry.rawFileName}
                    </p>
                    {activeEntry.masterFileName && (
                      <p className="mt-1 font-mono text-slate-400">
                        Master: {activeEntry.masterFileName}
                      </p>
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
                          onClick={() =>
                            moderateSubmission(
                              activeEntry.id,
                              action.status,
                              noteInput
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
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
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 100-Point Judging */}
      {tab === "JUDGING" && activeEntry && markDraft && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="glass rounded-2xl p-6 lg:col-span-5">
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

          <div className="glass rounded-2xl p-6 sm:p-8 lg:col-span-7">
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

              <button
                type="button"
                onClick={() => saveJudgeMark(markDraft)}
                className="cta-primary rounded-full px-6 py-2.5 text-xs font-semibold"
              >
                Save Judge Marksheet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Announcements, Webinars & Results Toggle */}
      {tab === "CMS" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="glass space-y-5 rounded-2xl p-7">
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
                onChange={(e) =>
                  setAnnTag(e.target.value as typeof annTag)
                }
                className="glass-subtle rounded-xl px-3.5 py-2 text-xs text-slate-200"
              >
                <option value="SUBMISSIONS" className="bg-[#001845]">
                  Submissions
                </option>
                <option value="WEBINARS" className="bg-[#001845]">
                  Webinars
                </option>
                <option value="COMMUNITY" className="bg-[#001845]">
                  Community
                </option>
                <option value="RESULTS" className="bg-[#001845]">
                  Results
                </option>
              </select>

              <button
                type="button"
                onClick={() => {
                  if (!annTitle.trim() || !annBody.trim()) return;
                  addAnnouncement({
                    title: annTitle.trim(),
                    body: annBody.trim(),
                    tag: annTag,
                    isPinned: false,
                  });
                  setAnnTitle("");
                  setAnnBody("");
                }}
                className="cta-primary rounded-full px-6 py-2.5 text-xs font-semibold"
              >
                Publish Update
              </button>
            </div>

            <div className="border-t border-blue-200/15 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    Winners Hall of Fame Reveal
                  </p>
                  <p className="text-xs text-slate-400">
                    Toggle Jan 8 official results visibility in Gallery.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResultsPublished(!resultsPublished)}
                  className={`rounded-full px-4 py-2 text-xs font-medium ${
                    resultsPublished
                      ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40"
                      : "glass-interactive text-slate-200"
                  }`}
                >
                  {resultsPublished ? "Published" : "Publish Results"}
                </button>
              </div>
            </div>
          </div>

          <div className="glass space-y-4 rounded-2xl p-7">
            <h2 className="text-lg font-semibold text-slate-100">
              Webinar Status &amp; Links
            </h2>
            {webinars.map((w) => (
              <div key={w.id} className="glass-subtle rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-100">
                    {w.moduleCode}: {w.title}
                  </p>
                  <select
                    value={w.status}
                    onChange={(e) =>
                      updateWebinar(w.id, {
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
                  value={w.zoomUrl}
                  onChange={(e) =>
                    updateWebinar(w.id, { zoomUrl: e.target.value })
                  }
                  placeholder="Zoom Join URL"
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
