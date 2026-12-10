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
import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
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

export interface SubmitEntryInput {
  profile: {
    fullName: string;
    dateOfBirth: string;
    affiliation: string;
    whatsappPhone: string;
    district: string;
  };
  entry: {
    track: CompetitionTrack;
    category: SubmissionCategory;
    subjectTag: string;
    title: string;
    description: string;
    captureDate: string;
    captureLocation: string;
    isMobileCapture: boolean;
    astroprocessorOptIn: boolean;
    cameraModel: string;
    opticsModel: string;
    focalLengthMm: string;
    mountTracker: string;
    iso: string;
    shutterExposure: string;
    apertureF: string;
    processingSoftware: string;
    processingNotes: string;
  };
  processedFile: File;
  rawFile: File;
  onProgress?: (stage: string, pct: number) => void;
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
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  refreshData: () => Promise<void>;
  signOut: () => Promise<void>;
  submitEntry: (input: SubmitEntryInput) => Promise<GallerySubmission>;
  withdrawSubmission: (id: string) => Promise<void>;
  moderateSubmission: (
    id: string,
    status: SubmissionStatus,
    note?: string
  ) => Promise<void>;
  toggleVote: (id: string) => Promise<{ ok: boolean; requiresAuth?: boolean; error?: string }>;
  saveJudgeMark: (mark: JudgeMark) => Promise<void>;
  addAnnouncement: (
    item: Omit<AnnouncementItem, "id" | "publishedAt">
  ) => Promise<void>;
  updateWebinar: (id: string, patch: Partial<WebinarItem>) => Promise<void>;
  setResultsPublished: (published: boolean) => Promise<void>;
  getPrivateRawSignedUrl: (storagePath: string) => Promise<string | null>;
  getMyQuota: (
    track: CompetitionTrack,
    category?: SubmissionCategory
  ) => { used: number; limit: number; lockedTrack: CompetitionTrack | null };
}

const LuminaContext = createContext<LuminaContextValue | null>(null);

function getFileExt(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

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

async function uploadWithTus(params: {
  bucket: string;
  objectPath: string;
  file: File;
  accessToken: string;
  onProgress?: (pct: number) => void;
}): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(params.file, {
      endpoint: `${supabaseUrl}/storage/v1/upload/resumable`,
      retryDelays: [0, 1500, 3000],
      headers: {
        authorization: `Bearer ${params.accessToken}`,
        apikey: anonKey,
        "x-upsert": "false",
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: {
        bucketName: params.bucket,
        objectName: params.objectPath,
        contentType: params.file.type || "application/octet-stream",
        cacheControl: "3600",
      },
      chunkSize: 6 * 1024 * 1024,
      onError(err) {
        reject(err);
      },
      onProgress(bytesUploaded, bytesTotal) {
        if (bytesTotal > 0 && params.onProgress) {
          params.onProgress(Math.round((bytesUploaded / bytesTotal) * 100));
        }
      },
      onSuccess() {
        params.onProgress?.(100);
        resolve();
      },
    });

    upload.start();
  });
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
  const [phaseOverride, setPhaseOverride] = useState<CompetitionPhase | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const resultsPublished = phaseOverride === "RESULTS_PUBLISHED";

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
            .select("*, submission_files(file_kind, storage_path, storage_bucket)")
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

        const mapPrivateSubmission = (
          row: Record<string, unknown>,
          compName: string,
          compAff: string
        ): GallerySubmission => {
          const files =
            (row.submission_files as
              | {
                  file_kind: string;
                  storage_path: string;
                  storage_bucket: string;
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
            affiliation: compAff,
            district: String(row.district ?? ""),
            track: row.track as CompetitionTrack,
            category: row.category as SubmissionCategory,
            subjectTag: String(row.subject_tag ?? ""),
            title: String(row.title),
            description: String(row.description ?? ""),
            captureDate: String(row.capture_date),
            captureLocation: String(row.capture_location),
            isMobileCapture: Boolean(row.is_mobile_capture),
            astroprocessorOptIn: Boolean(row.astroprocessor_opt_in),
            imageUrl: getPublicUrl(processed?.storage_path),
            rawStoragePath: raw?.storage_path,
            rawFileName: raw?.storage_path?.split("/").pop(),
            masterFileName: master?.storage_path?.split("/").pop(),
            cameraModel: String(row.camera_model),
            opticsModel: String(row.optics_model),
            focalLengthMm: String(row.focal_length_mm ?? ""),
            mountTracker: String(row.mount_tracker ?? ""),
            iso: String(row.iso ?? ""),
            shutterExposure: String(row.shutter_exposure),
            apertureF: String(row.aperture_f ?? ""),
            processingSoftware: String(row.processing_software),
            processingNotes: String(row.processing_notes ?? ""),
            status: row.status as SubmissionStatus,
            moderationNote: (row.moderation_note as string | null) ?? undefined,
            votes: 0,
            createdAt: String(row.created_at ?? ""),
          };
        };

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
                "*, competitors(full_name, affiliation), submission_files(file_kind, storage_path, storage_bucket)"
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
                | { full_name?: string; affiliation?: string }
                | null
                | undefined;
              return mapPrivateSubmission(
                row as Record<string, unknown>,
                comp?.full_name ?? "Competitor",
                comp?.affiliation ?? ""
              );
            })
          );

          const marksMap: Record<string, JudgeMark> = {};
          for (const m of marksRes.data ?? []) {
            marksMap[m.submission_id] = {
              submissionId: m.submission_id,
              technicalQuality: m.technical_quality,
              processingSkill: m.processing_skill,
              compositionAesthetics: m.composition_aesthetics,
              difficultyExecution: m.difficulty_execution,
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
    [supabase]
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
    setDrawerOpen(false);
  }, [supabase]);

  const getMyQuota = useCallback(
    (track: CompetitionTrack, category?: SubmissionCategory) => {
      const active = mySubmissions.filter((s) => s.status !== "WITHDRAWN");
      const lockedTrack =
        competitorProfile?.lockedTrack ?? active[0]?.track ?? null;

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
    },
    [mySubmissions, competitorProfile]
  );

  const submitEntry = useCallback(
    async (input: SubmitEntryInput): Promise<GallerySubmission> => {
      if (!supabase || !user) {
        throw new Error("Please sign in before submitting an entry.");
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Your session expired. Please sign in again.");
      }

      input.onProgress?.("Saving competitor profile...", 5);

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
        throw new Error(`Could not save competitor profile: ${profileErr.message}`);
      }

      const submissionId = crypto.randomUUID();
      const processedExt = getFileExt(input.processedFile.name) || ".jpg";
      const rawExt = getFileExt(input.rawFile.name) || ".dng";
      const processedPath = `${user.id}/${submissionId}/processed${processedExt}`;
      const rawPath = `${user.id}/${submissionId}/raw${rawExt}`;

      // Upload processed exhibition image
      input.onProgress?.("Uploading processed exhibition image...", 15);
      const { error: procUploadErr } = await supabase.storage
        .from("submissions-public")
        .upload(processedPath, input.processedFile, {
          contentType: input.processedFile.type || "image/jpeg",
          upsert: false,
        });

      if (procUploadErr) {
        throw new Error(`Processed image upload failed: ${procUploadErr.message}`);
      }

      // Upload private RAW verification file (resumable TUS for > 6 MB)
      input.onProgress?.("Uploading private RAW verification file...", 30);
      try {
        if (input.rawFile.size > 6 * 1024 * 1024) {
          await uploadWithTus({
            bucket: "submissions-raw-private",
            objectPath: rawPath,
            file: input.rawFile,
            accessToken: session.access_token,
            onProgress: (pct) => {
              const scaled = 30 + Math.round(pct * 0.55);
              input.onProgress?.(
                `Uploading private RAW verification file (${pct}%)...`,
                scaled
              );
            },
          });
        } else {
          const { error: rawUploadErr } = await supabase.storage
            .from("submissions-raw-private")
            .upload(rawPath, input.rawFile, {
              contentType: input.rawFile.type || "application/octet-stream",
              upsert: false,
            });
          if (rawUploadErr) throw rawUploadErr;
        }
      } catch (err) {
        // Clean up processed image if RAW upload fails
        await supabase.storage.from("submissions-public").remove([processedPath]);
        const msg = err instanceof Error ? err.message : "RAW upload failed";
        throw new Error(`RAW verification file upload failed: ${msg}`);
      }

      // Insert submission record (database trigger validates age, division lock, quota, capture window & assigns entry_code)
      input.onProgress?.("Recording official entry in database...", 90);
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
          capture_location: input.entry.captureLocation,
          district: input.profile.district,
          is_mobile_capture: input.entry.isMobileCapture,
          astroprocessor_opt_in: input.entry.astroprocessorOptIn,
          camera_model: input.entry.cameraModel,
          optics_model: input.entry.opticsModel,
          focal_length_mm: input.entry.focalLengthMm,
          mount_tracker: input.entry.mountTracker || "Fixed Tripod",
          iso: input.entry.iso,
          shutter_exposure: input.entry.shutterExposure,
          aperture_f: input.entry.apertureF,
          processing_software: input.entry.processingSoftware,
          processing_notes: input.entry.processingNotes || null,
          ethics_original_ack: true,
          ethics_no_ai_ack: true,
          ethics_license_ack: true,
        })
        .select("*")
        .single();

      if (subErr || !createdSub) {
        await Promise.all([
          supabase.storage.from("submissions-public").remove([processedPath]),
          supabase.storage.from("submissions-raw-private").remove([rawPath]),
        ]);
        throw new Error(subErr?.message || "Failed to record submission.");
      }

      // Insert submission file metadata rows
      const { error: filesErr } = await supabase.from("submission_files").insert([
        {
          submission_id: createdSub.id,
          file_kind: "PROCESSED",
          storage_bucket: "submissions-public",
          storage_path: processedPath,
          mime_type: input.processedFile.type || "image/jpeg",
          file_size_bytes: input.processedFile.size,
        },
        {
          submission_id: createdSub.id,
          file_kind: "RAW_VERIFICATION",
          storage_bucket: "submissions-raw-private",
          storage_path: rawPath,
          mime_type: input.rawFile.type || "application/octet-stream",
          file_size_bytes: input.rawFile.size,
        },
      ]);

      if (filesErr) {
        throw new Error(`Submission saved (${createdSub.entry_code}), but file metadata failed: ${filesErr.message}`);
      }

      input.onProgress?.("Submission complete!", 100);
      await loadData(user);

      return {
        id: createdSub.id,
        entryCode: createdSub.entry_code,
        competitorId: createdSub.competitor_id,
        photographerName: input.profile.fullName,
        affiliation: input.profile.affiliation,
        district: input.profile.district,
        track: createdSub.track,
        category: createdSub.category,
        subjectTag: createdSub.subject_tag ?? "",
        title: createdSub.title,
        description: createdSub.description ?? "",
        captureDate: createdSub.capture_date,
        captureLocation: createdSub.capture_location,
        isMobileCapture: createdSub.is_mobile_capture,
        astroprocessorOptIn: createdSub.astroprocessor_opt_in,
        imageUrl: getPublicUrl(processedPath),
        rawStoragePath: rawPath,
        rawFileName: input.rawFile.name,
        cameraModel: createdSub.camera_model,
        opticsModel: createdSub.optics_model,
        focalLengthMm: createdSub.focal_length_mm ?? "",
        mountTracker: createdSub.mount_tracker ?? "",
        iso: createdSub.iso ?? "",
        shutterExposure: createdSub.shutter_exposure,
        apertureF: createdSub.aperture_f ?? "",
        processingSoftware: createdSub.processing_software,
        processingNotes: createdSub.processing_notes ?? "",
        status: createdSub.status,
        votes: 0,
      };
    },
    [supabase, user, loadData]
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
          difficulty_execution: mark.difficultyExecution,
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

  const setResultsPublished = useCallback(
    async (published: boolean) => {
      if (!supabase || !user) return;
      const { error } = await supabase
        .from("competition_settings")
        .update({
          phase_override: published ? "RESULTS_PUBLISHED" : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (error) throw new Error(error.message);
      await loadData(user);
    },
    [supabase, user, loadData]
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
      drawerOpen,
      setDrawerOpen,
      refreshData,
      signOut,
      submitEntry,
      withdrawSubmission,
      moderateSubmission,
      toggleVote,
      saveJudgeMark,
      addAnnouncement,
      updateWebinar,
      setResultsPublished,
      getPrivateRawSignedUrl,
      getMyQuota,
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
      drawerOpen,
      refreshData,
      signOut,
      submitEntry,
      withdrawSubmission,
      moderateSubmission,
      toggleVote,
      saveJudgeMark,
      addAnnouncement,
      updateWebinar,
      setResultsPublished,
      getPrivateRawSignedUrl,
      getMyQuota,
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
