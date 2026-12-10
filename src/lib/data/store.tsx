"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import type { CompetitionPhase } from "../competition/phase";
import type {
  AnnouncementItem,
  GallerySubmission,
  SpeakerItem,
  WebinarItem,
} from "./types";

interface LuminaContextValue {
  dataLoading: boolean;
  schemaReady: boolean;
  submissions: GallerySubmission[];
  announcements: AnnouncementItem[];
  webinars: WebinarItem[];
  speakers: SpeakerItem[];
  phaseOverride: CompetitionPhase | null;
  resultsPublished: boolean;
  refreshData: () => Promise<void>;
}

const LuminaContext = createContext<LuminaContextValue | null>(null);

function getPublicUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return "";
  return `${baseUrl}/storage/v1/object/public/submissions-public/${path}`;
}

function isMissingTableError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (error.message ?? "").includes("schema cache")
  );
}

export function LuminaProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  const [dataLoading, setDataLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);

  const [submissions, setSubmissions] = useState<GallerySubmission[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [webinars, setWebinars] = useState<WebinarItem[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerItem[]>([]);
  const [phaseOverride, setPhaseOverride] = useState<CompetitionPhase | null>(
    null
  );

  const resultsPublished = phaseOverride === "RESULTS_PUBLISHED";

  const loadData = useCallback(async () => {
    if (!supabase) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    try {
      const [settingsRes, galleryRes, annRes, webRes, spkRes] =
        await Promise.all([
          supabase
            .from("competition_settings")
            .select("phase_override")
            .eq("id", 1)
            .maybeSingle(),
          supabase
            .from("public_gallery_entries")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("announcements")
            .select("*")
            .order("is_pinned", { ascending: false })
            .order("published_at", { ascending: false }),
          supabase
            .from("webinars")
            .select("*")
            .order("display_order", { ascending: true }),
          supabase.from("speakers").select("*"),
        ]);

      if (isMissingTableError(settingsRes.error)) {
        setSchemaReady(false);
        setDataLoading(false);
        return;
      }
      setSchemaReady(true);

      setPhaseOverride(
        (settingsRes.data?.phase_override as CompetitionPhase | null) ?? null
      );

      const speakerList: SpeakerItem[] = (spkRes.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        roleTitle: row.role_title,
        affiliation: row.affiliation,
        country: row.country,
        bio: row.bio,
        topics: row.topic_tags ?? [],
      }));
      setSpeakers(speakerList);

      const speakerMap = new Map(speakerList.map((s) => [s.id, s.name]));

      setWebinars(
        (webRes.data ?? []).map((w) => ({
          id: w.id,
          moduleCode: w.module_code,
          title: w.title,
          description: w.description,
          scheduledStart: w.scheduled_start ?? null,
          scheduledEnd: w.scheduled_end ?? null,
          status: w.status,
          zoomUrl: w.zoom_url ?? null,
          youtubeReplayUrl: w.youtube_replay_url ?? null,
          speakerNames: ((w.speaker_ids as string[] | null) ?? [])
            .map((sid) => speakerMap.get(sid))
            .filter(Boolean) as string[],
          displayOrder: w.display_order ?? 0,
        }))
      );

      setAnnouncements(
        (annRes.data ?? []).map((a) => ({
          id: a.id,
          title: a.title,
          body: a.body,
          tag: a.tag,
          isPinned: Boolean(a.is_pinned),
          ctaLabel: a.cta_label ?? undefined,
          ctaHref: a.cta_href ?? undefined,
          publishedAt: String(a.published_at ?? "").slice(0, 10),
        }))
      );

      setSubmissions(
        (galleryRes.data ?? []).map((row) => ({
          id: row.id,
          entryCode: row.entry_code,
          photographerName: row.photographer_name ?? "Competitor",
          affiliation: row.photographer_affiliation ?? "",
          district: row.district ?? "",
          track: row.track,
          category: row.category,
          subjectTag: row.subject_tag ?? "",
          title: row.title,
          description: row.description ?? "",
          captureDate: row.capture_date,
          captureLocation: row.capture_location,
          isMobileCapture: Boolean(row.is_mobile_capture),
          astroprocessorOptIn: Boolean(row.astroprocessor_opt_in),
          imageUrl: getPublicUrl(row.processed_image_path),
          cameraModel: row.camera_model,
          opticsModel: row.optics_model,
          focalLengthMm: row.focal_length_mm ?? "",
          mountTracker: row.mount_tracker ?? "",
          iso: row.iso ?? "",
          shutterExposure: row.shutter_exposure,
          apertureF: row.aperture_f ?? "",
          processingSoftware: row.processing_software,
          processingNotes: row.processing_notes ?? "",
          status: row.status,
          votes: Number(row.vote_count ?? 0),
          awardLabel: row.award_label ?? undefined,
          awardPlacement: row.award_placement ?? undefined,
          createdAt: row.created_at,
        }))
      );
    } finally {
      setDataLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const refreshData = useCallback(async () => {
    await loadData();
  }, [loadData]);

  const value = useMemo<LuminaContextValue>(
    () => ({
      dataLoading,
      schemaReady,
      submissions,
      announcements,
      webinars,
      speakers,
      phaseOverride,
      resultsPublished,
      refreshData,
    }),
    [
      dataLoading,
      schemaReady,
      submissions,
      announcements,
      webinars,
      speakers,
      phaseOverride,
      resultsPublished,
      refreshData,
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
