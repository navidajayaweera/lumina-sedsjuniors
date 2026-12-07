"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_SPEAKERS,
  INITIAL_SUBMISSIONS,
  INITIAL_WEBINARS,
  type AnnouncementItem,
  type GallerySubmission,
  type JudgeMark,
  type SpeakerItem,
  type WebinarItem,
} from "./mockData";
import type { CompetitionTrack, SubmissionCategory, SubmissionStatus } from "../competition/constants";

interface LuminaContextValue {
  submissions: GallerySubmission[];
  announcements: AnnouncementItem[];
  webinars: WebinarItem[];
  speakers: SpeakerItem[];
  judgeMarks: Record<string, JudgeMark>;
  votedIds: string[];
  resultsPublished: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  activeCompetitorEmail: string | null;
  setActiveCompetitorEmail: (email: string | null) => void;
  addSubmission: (
    entry: Omit<GallerySubmission, "id" | "entryCode" | "status" | "votes">
  ) => GallerySubmission;
  withdrawSubmission: (id: string) => void;
  moderateSubmission: (id: string, status: SubmissionStatus, note?: string) => void;
  toggleVote: (id: string) => void;
  saveJudgeMark: (mark: JudgeMark) => void;
  addAnnouncement: (item: Omit<AnnouncementItem, "id" | "publishedAt">) => void;
  updateWebinar: (id: string, patch: Partial<WebinarItem>) => void;
  setResultsPublished: (published: boolean) => void;
  getQuotaForEmail: (
    email: string,
    track: CompetitionTrack,
    category?: SubmissionCategory
  ) => { used: number; limit: number; lockedTrack: CompetitionTrack | null };
}

const LuminaContext = createContext<LuminaContextValue | null>(null);

const STORAGE_KEY = "lumina26_portal_state_v1";

export function LuminaProvider({ children }: { children: React.ReactNode }) {
  const [submissions, setSubmissions] = useState<GallerySubmission[]>(INITIAL_SUBMISSIONS);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(INITIAL_ANNOUNCEMENTS);
  const [webinars, setWebinars] = useState<WebinarItem[]>(INITIAL_WEBINARS);
  const [speakers] = useState<SpeakerItem[]>(INITIAL_SPEAKERS);
  const [judgeMarks, setJudgeMarks] = useState<Record<string, JudgeMark>>({});
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeCompetitorEmail, setActiveCompetitorEmail] = useState<string | null>(
    "demo.young@example.lk"
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.submissions)) setSubmissions(parsed.submissions);
        if (Array.isArray(parsed.announcements)) setAnnouncements(parsed.announcements);
        if (Array.isArray(parsed.webinars)) setWebinars(parsed.webinars);
        if (parsed.judgeMarks) setJudgeMarks(parsed.judgeMarks);
        if (Array.isArray(parsed.votedIds)) setVotedIds(parsed.votedIds);
        if (typeof parsed.resultsPublished === "boolean") {
          setResultsPublished(parsed.resultsPublished);
        }
        if (typeof parsed.activeCompetitorEmail === "string") {
          setActiveCompetitorEmail(parsed.activeCompetitorEmail);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          submissions,
          announcements,
          webinars,
          judgeMarks,
          votedIds,
          resultsPublished,
          activeCompetitorEmail,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [
    hydrated,
    submissions,
    announcements,
    webinars,
    judgeMarks,
    votedIds,
    resultsPublished,
    activeCompetitorEmail,
  ]);

  const getQuotaForEmail = (
    email: string,
    track: CompetitionTrack,
    category?: SubmissionCategory
  ) => {
    const normalized = email.trim().toLowerCase();
    const active = submissions.filter(
      (s) =>
        s.competitorEmail.toLowerCase() === normalized &&
        s.status !== "WITHDRAWN"
    );
    const lockedTrack = active[0]?.track ?? null;

    if (track === "YOUNG") {
      return {
        used: active.filter((s) => s.track === "YOUNG").length,
        limit: 5,
        lockedTrack,
      };
    }

    if (category && category !== "YOUNG_GENERAL") {
      return {
        used: active.filter(
          (s) => s.track === "OPEN" && s.category === category
        ).length,
        limit: 3,
        lockedTrack,
      };
    }

    return {
      used: active.filter((s) => s.track === "OPEN").length,
      limit: 12,
      lockedTrack,
    };
  };

  const addSubmission = (
    entry: Omit<GallerySubmission, "id" | "entryCode" | "status" | "votes">
  ): GallerySubmission => {
    const seq = String(submissions.length + 1).padStart(3, "0");
    const trackTag = entry.track === "YOUNG" ? "YNG" : "OPN";
    const catMap: Record<SubmissionCategory, string> = {
      DEEP_SKY: "DSO",
      SOLAR_SYSTEM: "SOL",
      NIGHTSCAPES: "NGT",
      PEOPLE_AND_SPACE: "PAS",
      YOUNG_GENERAL: "GEN",
    };

    const created: GallerySubmission = {
      ...entry,
      id: `sub-${Date.now()}`,
      entryCode: `LUM26-${trackTag}-${catMap[entry.category]}-${seq}`,
      status: "PENDING_VERIFICATION",
      votes: 0,
    };

    setSubmissions((prev) => [created, ...prev]);
    setActiveCompetitorEmail(entry.competitorEmail);
    return created;
  };

  const withdrawSubmission = (id: string) => {
    setSubmissions((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "WITHDRAWN" } : item
      )
    );
  };

  const moderateSubmission = (
    id: string,
    status: SubmissionStatus,
    note?: string
  ) => {
    setSubmissions((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status, moderationNote: note ?? item.moderationNote }
          : item
      )
    );
  };

  const toggleVote = (id: string) => {
    const already = votedIds.includes(id);
    setVotedIds((prev) =>
      already ? prev.filter((v) => v !== id) : [...prev, id]
    );
    setSubmissions((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, votes: Math.max(0, item.votes + (already ? -1 : 1)) }
          : item
      )
    );
  };

  const saveJudgeMark = (mark: JudgeMark) => {
    setJudgeMarks((prev) => ({ ...prev, [mark.submissionId]: mark }));
  };

  const addAnnouncement = (
    item: Omit<AnnouncementItem, "id" | "publishedAt">
  ) => {
    const next: AnnouncementItem = {
      ...item,
      id: `ann-${Date.now()}`,
      publishedAt: new Date().toISOString().slice(0, 10),
    };
    setAnnouncements((prev) => [next, ...prev]);
  };

  const updateWebinar = (id: string, patch: Partial<WebinarItem>) => {
    setWebinars((prev) =>
      prev.map((w) => (w.id === id ? { ...w, ...patch } : w))
    );
  };

  const value = useMemo(
    () => ({
      submissions,
      announcements,
      webinars,
      speakers,
      judgeMarks,
      votedIds,
      resultsPublished,
      drawerOpen,
      setDrawerOpen,
      activeCompetitorEmail,
      setActiveCompetitorEmail,
      addSubmission,
      withdrawSubmission,
      moderateSubmission,
      toggleVote,
      saveJudgeMark,
      addAnnouncement,
      updateWebinar,
      setResultsPublished,
      getQuotaForEmail,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      submissions,
      announcements,
      webinars,
      speakers,
      judgeMarks,
      votedIds,
      resultsPublished,
      drawerOpen,
      activeCompetitorEmail,
    ]
  );

  return (
    <LuminaContext.Provider value={value}>{children}</LuminaContext.Provider>
  );
}

export function useLumina() {
  const ctx = useContext(LuminaContext);
  if (!ctx) {
    throw new Error("useLumina must be used inside LuminaProvider");
  }
  return ctx;
}
