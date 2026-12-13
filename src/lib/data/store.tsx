"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  ENTRY_LIMITS,
  OPEN_CATEGORIES,
  type CompetitionTrack,
  type OpenCategory,
  type SubmissionCategory,
  type SubmissionStatus,
} from "../competition/constants";
import type { CompetitionPhase } from "../competition/phase";
import type {
  AnnouncementItem,
  AppRole,
  CompetitorProfile,
  GallerySubmission,
  JudgeMark,
  SpeakerItem,
  WebinarItem,
} from "./types";

export interface EntryFieldsInput {
  track: CompetitionTrack;
  category: SubmissionCategory;
  subjectTag: string;
  title: string;
  description: string;
  captureDate: string;
  captureDatesExtra?: string;
  captureLocation: string;
  skyConditions: string;
  mostPopularOptIn: boolean;
  isMobileCapture: boolean;
  astroprocessorOptIn: boolean;
  rawDriveUrl: string;
  cameraModel: string;
  opticsModel: string;
  focalLengthMm: string;
  mountTracker: string;
  guideScope?: string;
  guideCamera?: string;
  mobileSpecs?: string;
  iso: string;
  shutterExposure: string;
  totalIntegrationTime: string;
  apertureF: string;
  isStacked: boolean;
  lightsCount?: string;
  darksCount?: string;
  biasesCount?: string;
  flatsCount?: string;
  darkFlatsCount?: string;
  processingSoftware: string;
  processingNotes: string;
}

export interface SubmitEntryInput {
  profile: {
    fullName: string;
    dateOfBirth: string;
    affiliation: string;
    whatsappPhone: string;
    district: string;
  };
  entry: EntryFieldsInput;
  processedFile: File;
  imageWidth?: number;
  imageHeight?: number;
  onProgress?: (stage: string, pct: number) => void;
}

export interface UpdateEntryInput {
  profile: {
    fullName: string;
    dateOfBirth: string;
    affiliation: string;
    whatsappPhone: string;
    district: string;
  };
  entry: EntryFieldsInput;
  processedFile?: File | null;
  imageWidth?: number;
  imageHeight?: number;
  onProgress?: (stage: string, pct: number) => void;
}

export interface CategoryQuotaSummary {
  lockedTrack: CompetitionTrack | null;
  youngUsed: number;
  youngLimit: number;
  youngRemaining: number;
  openTotalUsed: number;
  openTotalLimit: number;
  openTotalRemaining: number;
  byOpenCategory: Record<
    OpenCategory,
    { used: number; limit: number; remaining: number }
  >;
}

interface LuminaContextValue {
  user: User | null;
  authLoading: boolean;
  dataLoading: boolean;
  schemaReady: boolean;
  userRole: AppRole;
  competitorProfile: CompetitorProfile | null;
  submissions: GallerySubmission[];
  mySubmissions: GallerySubmission[];
  allSubmissions: GallerySubmission[];
  announcements: AnnouncementItem[];
  webinars: WebinarItem[];
  speakers: SpeakerItem[];
  judgeMarks: Record<string, JudgeMark>;
  votedIds: string[];
  phaseOverride: CompetitionPhase | null;
  resultsPublished: boolean;
  refreshData: () => Promise<void>;
  signOut: () => Promise<void>;
  submitEntry: (input: SubmitEntryInput) => Promise<GallerySubmission>;
  updateEntry: (
    submissionId: string,
    input: UpdateEntryInput
  ) => Promise<GallerySubmission>;
  withdrawSubmission: (id: string) => Promise<void>;
  moderateSubmission: (
    id: string,
    status: SubmissionStatus,
    note?: string
  ) => Promise<void>;
  toggleVote: (
    id: string
  ) => Promise<{ ok: boolean; requiresAuth?: boolean; error?: string }>;
  saveJudgeMark: (mark: JudgeMark) => Promise<void>;
  addAnnouncement: (
    item: Omit<AnnouncementItem, "id" | "publishedAt">
  ) => Promise<void>;
  updateWebinar: (id: string, patch: Partial<WebinarItem>) => Promise<void>;
  setResultsPublished: (published: boolean) => Promise<void>;
  setPhaseOverride: (phase: CompetitionPhase | null) => Promise<void>;
  getPrivateRawSignedUrl: (storagePath: string) => Promise<string | null>;
  getMyQuota: (
    track: CompetitionTrack,
    category?: SubmissionCategory,
    excludeSubmissionId?: string
  ) => { used: number; limit: number; lockedTrack: CompetitionTrack | null };
  getCategoryQuotas: () => CategoryQuotaSummary;
}

const LuminaContext = createContext<LuminaContextValue | null>(null);

function getPublicUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return "";
  return `${baseUrl}/storage/v1/object/public/submissions-public/${path}`;
}

function isMissingTableError(
  error: { code?: string; message?: string } | null
) {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (error.message ?? "").includes("schema cache")
  );
}

export function LuminaProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);

  const [userRole, setUserRole] = useState<AppRole>("competitor");
  const [competitorProfile, setCompetitorProfile] =
    useState<CompetitorProfile | null>(null);
  const [submissions, setSubmissions] = useState<GallerySubmission[]>([]);
  const [mySubmissions, setMySubmissions] = useState<GallerySubmission[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<GallerySubmission[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [webinars, setWebinars] = useState<WebinarItem[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerItem[]>([]);
  const [judgeMarks, setJudgeMarks] = useState<Record<string, JudgeMark>>({});
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [phaseOverride, setPhaseOverrideState] =
    useState<CompetitionPhase | null>(null);

  const resultsPublished = phaseOverride === "RESULTS_PUBLISHED";

  const mapPrivateSubmission = useCallback(
    (
      row: Record<string, unknown>,
      compName: string,
      compAff: string,
      compEmail?: string,
      compPhone?: string
    ): GallerySubmission => {
      const files =
        (row.submission_files as
          | {
              file_kind: string;
              storage_path: string;
              storage_bucket: string;
              width_px?: number | null;
              height_px?: number | null;
              file_size_bytes?: number | null;
            }[]
          | undefined) ?? [];
      const processed = files.find((f) => f.file_kind === "PROCESSED");
      const raw = files.find((f) => f.file_kind === "RAW_VERIFICATION");
      const master = files.find((f) => f.file_kind === "STACKED_MASTER");

      return {
        id: String(row.id),
        entryCode: String(row.entry_code),
        competitorId: String(row.competitor_id),
        photographerName: compName,
        photographerEmail: compEmail,
        photographerPhone: compPhone,
        affiliation: compAff,
        district: String(row.district ?? ""),
        track: row.track as CompetitionTrack,
        category: row.category as SubmissionCategory,
        subjectTag: String(row.subject_tag ?? ""),
        title: String(row.title),
        description: String(row.description ?? ""),
        captureDate: String(row.capture_date),
        captureDatesExtra: (row.capture_dates_extra as string | null) ?? "",
        captureLocation: String(row.capture_location),
        skyConditions: String(row.sky_conditions ?? ""),
        mostPopularOptIn: Boolean(row.most_popular_opt_in),
        isMobileCapture: Boolean(row.is_mobile_capture),
        astroprocessorOptIn: Boolean(row.astroprocessor_opt_in),
        imageUrl: getPublicUrl(processed?.storage_path),
        processedStoragePath: processed?.storage_path,
        imageWidth: processed?.width_px ?? undefined,
        imageHeight: processed?.height_px ?? undefined,
        imageFileSize: processed?.file_size_bytes
          ? Number(processed.file_size_bytes)
          : undefined,
        rawDriveUrl: (row.raw_drive_url as string | null) ?? undefined,
        rawStoragePath: raw?.storage_path,
        rawFileName: raw?.storage_path?.split("/").pop(),
        masterFileName: master?.storage_path?.split("/").pop(),
        cameraModel: String(row.camera_model),
        opticsModel: String(row.optics_model),
        focalLengthMm: String(row.focal_length_mm ?? ""),
        mountTracker: String(row.mount_tracker ?? ""),
        guideScope: (row.guide_scope as string | null) ?? "",
        guideCamera: (row.guide_camera as string | null) ?? "",
        mobileSpecs: (row.mobile_specs as string | null) ?? "",
        iso: String(row.iso ?? ""),
        shutterExposure: String(row.shutter_exposure),
        totalIntegrationTime: String(row.total_integration_time ?? ""),
        apertureF: String(row.aperture_f ?? ""),
        isStacked: Boolean(row.is_stacked),
        lightsCount: (row.lights_count as string | null) ?? "",
        darksCount: (row.darks_count as string | null) ?? "",
        biasesCount: (row.biases_count as string | null) ?? "",
        flatsCount: (row.flats_count as string | null) ?? "",
        darkFlatsCount: (row.dark_flats_count as string | null) ?? "",
        processingSoftware: String(row.processing_software),
        processingNotes: String(row.processing_notes ?? ""),
        status: row.status as SubmissionStatus,
        moderationNote: (row.moderation_note as string | null) ?? undefined,
        votes: 0,
        createdAt: String(row.created_at ?? ""),
        updatedAt: String(row.updated_at ?? ""),
      };
    },
    []
  );

  const loadData = useCallback(
    async (currentUser: User | null) => {
      if (!supabase) {
        setDataLoading(false);
        return;
      }

      setDataLoading(true);
      try {
        // 1. Public tables & safe public exhibition view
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

        setPhaseOverrideState(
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
            captureDatesExtra: row.capture_dates_extra ?? "",
            captureLocation: row.capture_location,
            skyConditions: row.sky_conditions ?? "",
            mostPopularOptIn: Boolean(row.most_popular_opt_in),
            isMobileCapture: Boolean(row.is_mobile_capture),
            astroprocessorOptIn: Boolean(row.astroprocessor_opt_in),
            imageUrl: getPublicUrl(row.processed_image_path),
            imageWidth: row.image_width ?? undefined,
            imageHeight: row.image_height ?? undefined,
            imageFileSize: row.image_file_size
              ? Number(row.image_file_size)
              : undefined,
            cameraModel: row.camera_model,
            opticsModel: row.optics_model,
            focalLengthMm: row.focal_length_mm ?? "",
            mountTracker: row.mount_tracker ?? "",
            guideScope: row.guide_scope ?? "",
            guideCamera: row.guide_camera ?? "",
            mobileSpecs: row.mobile_specs ?? "",
            iso: row.iso ?? "",
            shutterExposure: row.shutter_exposure,
            totalIntegrationTime: row.total_integration_time ?? "",
            apertureF: row.aperture_f ?? "",
            isStacked: Boolean(row.is_stacked),
            lightsCount: row.lights_count ?? "",
            darksCount: row.darks_count ?? "",
            biasesCount: row.biases_count ?? "",
            flatsCount: row.flats_count ?? "",
            darkFlatsCount: row.dark_flats_count ?? "",
            processingSoftware: row.processing_software,
            processingNotes: row.processing_notes ?? "",
            status: row.status,
            votes: Number(row.vote_count ?? 0),
            awardLabel: row.award_label ?? undefined,
            awardPlacement: row.award_placement ?? undefined,
            createdAt: row.created_at,
          }))
        );

        // 2. Authenticated user state
        if (!currentUser) {
          setUserRole("competitor");
          setCompetitorProfile(null);
          setMySubmissions([]);
          setAllSubmissions([]);
          setJudgeMarks({});
          setVotedIds([]);
          return;
        }

        const [roleRes, profileRes, mySubsRes, myVotesRes] = await Promise.all([
          supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", currentUser.id)
            .maybeSingle(),
          supabase
            .from("competitors")
            .select("*")
            .eq("id", currentUser.id)
            .maybeSingle(),
          supabase
            .from("submissions")
            .select(
              "*, submission_files(file_kind, storage_path, storage_bucket, width_px, height_px, file_size_bytes)"
            )
            .eq("competitor_id", currentUser.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("public_votes")
            .select("submission_id")
            .eq("voter_key", currentUser.id),
        ]);

        const role: AppRole = (roleRes.data?.role as AppRole) ?? "competitor";
        setUserRole(role);

        if (profileRes.data) {
          setCompetitorProfile({
            id: profileRes.data.id,
            fullName: profileRes.data.full_name,
            dateOfBirth: profileRes.data.date_of_birth,
            affiliation: profileRes.data.affiliation,
            whatsappPhone: profileRes.data.whatsapp_phone,
            email: profileRes.data.email,
            district: profileRes.data.district,
            lockedTrack: profileRes.data.locked_track ?? null,
          });
        } else {
          setCompetitorProfile(null);
        }

        setVotedIds((myVotesRes.data ?? []).map((v) => v.submission_id));

        setMySubmissions(
          (mySubsRes.data ?? []).map((row) =>
            mapPrivateSubmission(
              row as Record<string, unknown>,
              profileRes.data?.full_name ?? currentUser.email ?? "Competitor",
              profileRes.data?.affiliation ?? ""
            )
          )
        );

        // 3. Committee (Admin / Judge) full submissions & judge marks
        if (role === "admin" || role === "judge") {
          const [allSubsRes, marksRes] = await Promise.all([
            supabase
              .from("submissions")
              .select(
                "*, competitors(full_name, email, whatsapp_phone, affiliation), submission_files(file_kind, storage_path, storage_bucket, width_px, height_px, file_size_bytes)"
              )
              .order("created_at", { ascending: false }),
            supabase
              .from("judge_scores")
              .select("*")
              .eq("judge_id", currentUser.id),
          ]);

          setAllSubmissions(
            (allSubsRes.data ?? []).map((row) => {
              const comp = row.competitors as
                | {
                    full_name?: string;
                    email?: string;
                    whatsapp_phone?: string;
                    affiliation?: string;
                  }
                | null
                | undefined;
              return mapPrivateSubmission(
                row as Record<string, unknown>,
                comp?.full_name ?? "Competitor",
                comp?.affiliation ?? "",
                comp?.email ?? "",
                comp?.whatsapp_phone ?? ""
              );
            })
          );

          const marksMap: Record<string, JudgeMark> = {};
          for (const m of marksRes.data ?? []) {
            marksMap[m.submission_id] = {
              submissionId: m.submission_id,
              technicalQuality: Number(m.technical_quality ?? 0),
              processingSkill: Number(m.processing_skill ?? 0),
              compositionAesthetics: Number(m.composition_aesthetics ?? 0),
              scientificValue: Number(m.scientific_value ?? 0),
              workflowAuthenticity: Number(m.workflow_authenticity ?? 0),
              comments: m.comments ?? "",
            };
          }
          setJudgeMarks(marksMap);
        } else {
          setAllSubmissions([]);
          setJudgeMarks({});
        }
      } finally {
        setDataLoading(false);
      }
    },
    [supabase, mapPrivateSubmission]
  );

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      setDataLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUser(data.user ?? null);
      setAuthLoading(false);
      void loadData(data.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthLoading(false);
      void loadData(nextUser);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadData]);

  const refreshData = useCallback(async () => {
    await loadData(user);
  }, [loadData, user]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  const getMyQuota = useCallback(
    (
      track: CompetitionTrack,
      category?: SubmissionCategory,
      excludeSubmissionId?: string
    ) => {
      const active = mySubmissions.filter(
        (s) => s.status !== "WITHDRAWN" && s.id !== excludeSubmissionId
      );
      const allActive = mySubmissions.filter((s) => s.status !== "WITHDRAWN");
      const lockedTrack =
        competitorProfile?.lockedTrack ?? allActive[0]?.track ?? null;

      if (track === "YOUNG") {
        return {
          used: active.filter((s) => s.track === "YOUNG").length,
          limit: ENTRY_LIMITS.YOUNG_MAX_TOTAL,
          lockedTrack,
        };
      }

      if (category && category !== "YOUNG_GENERAL") {
        return {
          used: active.filter(
            (s) => s.track === "OPEN" && s.category === category
          ).length,
          limit: ENTRY_LIMITS.OPEN_MAX_PER_CATEGORY,
          lockedTrack,
        };
      }

      return {
        used: active.filter((s) => s.track === "OPEN").length,
        limit: ENTRY_LIMITS.OPEN_MAX_TOTAL,
        lockedTrack,
      };
    },
    [mySubmissions, competitorProfile]
  );

  const getCategoryQuotas = useCallback((): CategoryQuotaSummary => {
    const active = mySubmissions.filter((s) => s.status !== "WITHDRAWN");
    const lockedTrack =
      competitorProfile?.lockedTrack ?? active[0]?.track ?? null;

    const youngUsed = active.filter((s) => s.track === "YOUNG").length;
    const openTotalUsed = active.filter((s) => s.track === "OPEN").length;

    const byOpenCategory = {} as CategoryQuotaSummary["byOpenCategory"];
    for (const cat of OPEN_CATEGORIES) {
      const used = active.filter(
        (s) => s.track === "OPEN" && s.category === cat.id
      ).length;
      byOpenCategory[cat.id] = {
        used,
        limit: ENTRY_LIMITS.OPEN_MAX_PER_CATEGORY,
        remaining: Math.max(0, ENTRY_LIMITS.OPEN_MAX_PER_CATEGORY - used),
      };
    }

    return {
      lockedTrack,
      youngUsed,
      youngLimit: ENTRY_LIMITS.YOUNG_MAX_TOTAL,
      youngRemaining: Math.max(0, ENTRY_LIMITS.YOUNG_MAX_TOTAL - youngUsed),
      openTotalUsed,
      openTotalLimit: ENTRY_LIMITS.OPEN_MAX_TOTAL,
      openTotalRemaining: Math.max(
        0,
        ENTRY_LIMITS.OPEN_MAX_TOTAL - openTotalUsed
      ),
      byOpenCategory,
    };
  }, [mySubmissions, competitorProfile]);

  const submitEntry = useCallback(
    async (input: SubmitEntryInput): Promise<GallerySubmission> => {
      if (!supabase || !user) {
        throw new Error("Please sign in before submitting an entry.");
      }

      input.onProgress?.("Saving competitor profile...", 10);

      const { error: profileErr } = await supabase.from("competitors").upsert(
        {
          id: user.id,
          full_name: input.profile.fullName,
          date_of_birth: input.profile.dateOfBirth,
          affiliation: input.profile.affiliation,
          whatsapp_phone: input.profile.whatsappPhone,
          email: user.email ?? "",
          district: input.profile.district,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (profileErr) {
        throw new Error(
          `Could not save competitor profile: ${profileErr.message}`
        );
      }

      const submissionId = crypto.randomUUID();
      const processedPath = `${user.id}/${submissionId}/processed.jpg`;

      // Upload processed JPEG exhibition image (max 4 MB)
      input.onProgress?.("Uploading final JPEG photograph...", 35);
      const { error: procUploadErr } = await supabase.storage
        .from("submissions-public")
        .upload(processedPath, input.processedFile, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (procUploadErr) {
        throw new Error(
          `Processed image upload failed: ${procUploadErr.message}`
        );
      }

      // Insert submission record (DB trigger validates window, age, track lock, quota & assigns entry_code)
      input.onProgress?.("Recording official entry in database...", 75);
      const { data: createdSub, error: subErr } = await supabase
        .from("submissions")
        .insert({
          id: submissionId,
          entry_code: "",
          competitor_id: user.id,
          track: input.entry.track,
          category: input.entry.category,
          subject_tag: input.entry.subjectTag,
          title: input.entry.title,
          description: input.entry.description,
          capture_date: input.entry.captureDate,
          capture_dates_extra: input.entry.captureDatesExtra || null,
          capture_location: input.entry.captureLocation,
          sky_conditions: input.entry.skyConditions,
          district: input.profile.district,
          most_popular_opt_in: input.entry.mostPopularOptIn,
          is_mobile_capture: input.entry.isMobileCapture,
          astroprocessor_opt_in: input.entry.astroprocessorOptIn,
          raw_drive_url: input.entry.rawDriveUrl,
          camera_model: input.entry.cameraModel,
          optics_model: input.entry.opticsModel,
          focal_length_mm: input.entry.focalLengthMm,
          mount_tracker: input.entry.mountTracker || "Fixed Tripod",
          guide_scope: input.entry.guideScope || null,
          guide_camera: input.entry.guideCamera || null,
          mobile_specs: input.entry.mobileSpecs || null,
          iso: input.entry.iso,
          shutter_exposure: input.entry.shutterExposure,
          total_integration_time: input.entry.totalIntegrationTime,
          aperture_f: input.entry.apertureF,
          is_stacked: input.entry.isStacked,
          lights_count: input.entry.isStacked
            ? input.entry.lightsCount || null
            : null,
          darks_count: input.entry.isStacked
            ? input.entry.darksCount || null
            : null,
          biases_count: input.entry.isStacked
            ? input.entry.biasesCount || null
            : null,
          flats_count: input.entry.isStacked
            ? input.entry.flatsCount || null
            : null,
          dark_flats_count: input.entry.isStacked
            ? input.entry.darkFlatsCount || null
            : null,
          processing_software: input.entry.processingSoftware,
          processing_notes: input.entry.processingNotes,
          ethics_original_ack: true,
          ethics_no_ai_ack: true,
          ethics_license_ack: true,
        })
        .select("*")
        .single();

      if (subErr || !createdSub) {
        await supabase.storage
          .from("submissions-public")
          .remove([processedPath]);
        throw new Error(subErr?.message || "Failed to record submission.");
      }

      // Insert processed image file metadata row
      const { error: filesErr } = await supabase
        .from("submission_files")
        .insert([
          {
            submission_id: createdSub.id,
            file_kind: "PROCESSED",
            storage_bucket: "submissions-public",
            storage_path: processedPath,
            mime_type: "image/jpeg",
            file_size_bytes: input.processedFile.size,
            width_px: input.imageWidth || null,
            height_px: input.imageHeight || null,
          },
        ]);

      if (filesErr) {
        throw new Error(
          `Submission saved (${createdSub.entry_code}), but file metadata failed: ${filesErr.message}`
        );
      }

      input.onProgress?.("Submission complete!", 100);
      await loadData(user);

      return mapPrivateSubmission(
        {
          ...createdSub,
          submission_files: [
            {
              file_kind: "PROCESSED",
              storage_bucket: "submissions-public",
              storage_path: processedPath,
              width_px: input.imageWidth ?? null,
              height_px: input.imageHeight ?? null,
              file_size_bytes: input.processedFile.size,
            },
          ],
        },
        input.profile.fullName,
        input.profile.affiliation
      );
    },
    [supabase, user, loadData, mapPrivateSubmission]
  );

  const updateEntry = useCallback(
    async (
      submissionId: string,
      input: UpdateEntryInput
    ): Promise<GallerySubmission> => {
      if (!supabase || !user) {
        throw new Error("Please sign in before updating an entry.");
      }

      input.onProgress?.("Updating competitor profile...", 10);

      const { error: profileErr } = await supabase.from("competitors").upsert(
        {
          id: user.id,
          full_name: input.profile.fullName,
          date_of_birth: input.profile.dateOfBirth,
          affiliation: input.profile.affiliation,
          whatsapp_phone: input.profile.whatsappPhone,
          email: user.email ?? "",
          district: input.profile.district,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (profileErr) {
        throw new Error(
          `Could not update competitor profile: ${profileErr.message}`
        );
      }

      let newProcessedPath: string | null = null;
      if (input.processedFile) {
        input.onProgress?.("Uploading replacement JPEG photograph...", 35);
        newProcessedPath = `${user.id}/${submissionId}/processed-${Date.now()}.jpg`;
        const { error: uploadErr } = await supabase.storage
          .from("submissions-public")
          .upload(newProcessedPath, input.processedFile, {
            contentType: "image/jpeg",
            upsert: false,
          });
        if (uploadErr) {
          throw new Error(
            `Replacement image upload failed: ${uploadErr.message}`
          );
        }
      }

      input.onProgress?.("Saving updated submission details...", 75);
      const { data: updatedSub, error: updateErr } = await supabase
        .from("submissions")
        .update({
          category: input.entry.category,
          subject_tag: input.entry.subjectTag,
          title: input.entry.title,
          description: input.entry.description,
          capture_date: input.entry.captureDate,
          capture_dates_extra: input.entry.captureDatesExtra || null,
          capture_location: input.entry.captureLocation,
          sky_conditions: input.entry.skyConditions,
          district: input.profile.district,
          most_popular_opt_in: input.entry.mostPopularOptIn,
          is_mobile_capture: input.entry.isMobileCapture,
          astroprocessor_opt_in: input.entry.astroprocessorOptIn,
          raw_drive_url: input.entry.rawDriveUrl,
          camera_model: input.entry.cameraModel,
          optics_model: input.entry.opticsModel,
          focal_length_mm: input.entry.focalLengthMm,
          mount_tracker: input.entry.mountTracker || "Fixed Tripod",
          guide_scope: input.entry.guideScope || null,
          guide_camera: input.entry.guideCamera || null,
          mobile_specs: input.entry.mobileSpecs || null,
          iso: input.entry.iso,
          shutter_exposure: input.entry.shutterExposure,
          total_integration_time: input.entry.totalIntegrationTime,
          aperture_f: input.entry.apertureF,
          is_stacked: input.entry.isStacked,
          lights_count: input.entry.isStacked
            ? input.entry.lightsCount || null
            : null,
          darks_count: input.entry.isStacked
            ? input.entry.darksCount || null
            : null,
          biases_count: input.entry.isStacked
            ? input.entry.biasesCount || null
            : null,
          flats_count: input.entry.isStacked
            ? input.entry.flatsCount || null
            : null,
          dark_flats_count: input.entry.isStacked
            ? input.entry.darkFlatsCount || null
            : null,
          processing_software: input.entry.processingSoftware,
          processing_notes: input.entry.processingNotes,
          status: "PENDING_VERIFICATION",
          updated_at: new Date().toISOString(),
        })
        .eq("id", submissionId)
        .eq("competitor_id", user.id)
        .select(
          "*, submission_files(file_kind, storage_path, storage_bucket, width_px, height_px, file_size_bytes)"
        )
        .single();

      if (updateErr || !updatedSub) {
        if (newProcessedPath) {
          await supabase.storage
            .from("submissions-public")
            .remove([newProcessedPath]);
        }
        throw new Error(updateErr?.message || "Failed to update submission.");
      }

      if (newProcessedPath && input.processedFile) {
        const { error: fileUpsertErr } = await supabase
          .from("submission_files")
          .upsert(
            {
              submission_id: submissionId,
              file_kind: "PROCESSED",
              storage_bucket: "submissions-public",
              storage_path: newProcessedPath,
              mime_type: "image/jpeg",
              file_size_bytes: input.processedFile.size,
              width_px: input.imageWidth || null,
              height_px: input.imageHeight || null,
            },
            { onConflict: "submission_id,file_kind" }
          );

        if (fileUpsertErr) {
          throw new Error(
            `Updated details saved, but image metadata update failed: ${fileUpsertErr.message}`
          );
        }
      }

      input.onProgress?.("Changes saved!", 100);
      await loadData(user);

      return mapPrivateSubmission(
        updatedSub as Record<string, unknown>,
        input.profile.fullName,
        input.profile.affiliation
      );
    },
    [supabase, user, loadData, mapPrivateSubmission]
  );

  const withdrawSubmission = useCallback(
    async (id: string) => {
      if (!supabase || !user) return;
      const { error } = await supabase
        .from("submissions")
        .update({ status: "WITHDRAWN", updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("competitor_id", user.id);

      if (error) {
        throw new Error(error.message);
      }
      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const moderateSubmission = useCallback(
    async (id: string, status: SubmissionStatus, note?: string) => {
      if (!supabase || !user) return;
      const { error } = await supabase
        .from("submissions")
        .update({
          status,
          moderation_note: note ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) throw new Error(error.message);

      await supabase.from("audit_logs").insert({
        actor_id: user.id,
        action: `MODERATE_${status}`,
        entity_type: "submission",
        entity_id: id,
        metadata: { moderation_note: note ?? null },
      });

      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const toggleVote = useCallback(
    async (
      id: string
    ): Promise<{ ok: boolean; requiresAuth?: boolean; error?: string }> => {
      if (!supabase) return { ok: false, error: "Database unavailable" };
      if (!user) return { ok: false, requiresAuth: true };

      const already = votedIds.includes(id);
      if (already) {
        const { error } = await supabase
          .from("public_votes")
          .delete()
          .eq("submission_id", id)
          .eq("voter_key", user.id);
        if (error) return { ok: false, error: error.message };
      } else {
        const { error } = await supabase.from("public_votes").insert({
          submission_id: id,
          voter_key: user.id,
        });
        if (error) return { ok: false, error: error.message };
      }

      await loadData(user);
      return { ok: true };
    },
    [supabase, user, votedIds, loadData]
  );

  const saveJudgeMark = useCallback(
    async (mark: JudgeMark) => {
      if (!supabase || !user) return;
      const { error } = await supabase.from("judge_scores").upsert(
        {
          submission_id: mark.submissionId,
          judge_id: user.id,
          technical_quality: mark.technicalQuality,
          processing_skill: mark.processingSkill,
          composition_aesthetics: mark.compositionAesthetics,
          scientific_value: mark.scientificValue,
          workflow_authenticity: mark.workflowAuthenticity,
          comments: mark.comments || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "submission_id,judge_id" }
      );
      if (error) throw new Error(error.message);
      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const addAnnouncement = useCallback(
    async (item: Omit<AnnouncementItem, "id" | "publishedAt">) => {
      if (!supabase || !user) return;
      const { error } = await supabase.from("announcements").insert({
        title: item.title,
        body: item.body,
        tag: item.tag,
        is_pinned: item.isPinned,
        cta_label: item.ctaLabel ?? null,
        cta_href: item.ctaHref ?? null,
        created_by: user.id,
      });
      if (error) throw new Error(error.message);
      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const updateWebinar = useCallback(
    async (id: string, patch: Partial<WebinarItem>) => {
      if (!supabase || !user) return;
      const dbPatch: Record<string, unknown> = {};
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.zoomUrl !== undefined) dbPatch.zoom_url = patch.zoomUrl || null;
      if (patch.youtubeReplayUrl !== undefined)
        dbPatch.youtube_replay_url = patch.youtubeReplayUrl || null;
      if (patch.scheduledStart !== undefined)
        dbPatch.scheduled_start = patch.scheduledStart || null;
      if (patch.scheduledEnd !== undefined)
        dbPatch.scheduled_end = patch.scheduledEnd || null;

      const { error } = await supabase
        .from("webinars")
        .update(dbPatch)
        .eq("id", id);
      if (error) throw new Error(error.message);
      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const setPhaseOverride = useCallback(
    async (phase: CompetitionPhase | null) => {
      if (!supabase || !user) return;
      const { error } = await supabase
        .from("competition_settings")
        .update({
          phase_override: phase,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (error) throw new Error(error.message);
      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const setResultsPublished = useCallback(
    async (published: boolean) => {
      await setPhaseOverride(published ? "RESULTS_PUBLISHED" : null);
    },
    [setPhaseOverride]
  );

  const getPrivateRawSignedUrl = useCallback(
    async (storagePath: string): Promise<string | null> => {
      if (!supabase || !storagePath) return null;
      const { data, error } = await supabase.storage
        .from("submissions-raw-private")
        .createSignedUrl(storagePath, 300);
      if (error || !data?.signedUrl) return null;
      return data.signedUrl;
    },
    [supabase]
  );

  const value = useMemo<LuminaContextValue>(
    () => ({
      user,
      authLoading,
      dataLoading,
      schemaReady,
      userRole,
      competitorProfile,
      submissions,
      mySubmissions,
      allSubmissions,
      announcements,
      webinars,
      speakers,
      judgeMarks,
      votedIds,
      phaseOverride,
      resultsPublished,
      refreshData,
      signOut,
      submitEntry,
      updateEntry,
      withdrawSubmission,
      moderateSubmission,
      toggleVote,
      saveJudgeMark,
      addAnnouncement,
      updateWebinar,
      setResultsPublished,
      setPhaseOverride,
      getPrivateRawSignedUrl,
      getMyQuota,
      getCategoryQuotas,
    }),
    [
      user,
      authLoading,
      dataLoading,
      schemaReady,
      userRole,
      competitorProfile,
      submissions,
      mySubmissions,
      allSubmissions,
      announcements,
      webinars,
      speakers,
      judgeMarks,
      votedIds,
      phaseOverride,
      resultsPublished,
      refreshData,
      signOut,
      submitEntry,
      updateEntry,
      withdrawSubmission,
      moderateSubmission,
      toggleVote,
      saveJudgeMark,
      addAnnouncement,
      updateWebinar,
      setResultsPublished,
      setPhaseOverride,
      getPrivateRawSignedUrl,
      getMyQuota,
      getCategoryQuotas,
    ]
  );

  return (
    <LuminaContext.Provider value={value}>{children}</LuminaContext.Provider>
  );
}

export function useLumina(): LuminaContextValue {
  const ctx = useContext(LuminaContext);
  if (!ctx) {
    throw new Error("useLumina must be used inside LuminaProvider");
  }
  return ctx;
}
