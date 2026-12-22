"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicConfig } from "@/lib/env";
import { GENERIC_CONTACT_ERROR, toUserErrorMessage } from "@/lib/userErrors";
import {
  ENTRY_LIMITS,
  OPEN_CATEGORIES,
  type CompetitionTrack,
  type OpenCategory,
  type SubmissionCategory,
  type SubmissionStatus,
} from "../competition/constants";
import { normalizeSiteMode, type SiteMode } from "../competition/phase";
import type { AppRole, CompetitorProfile, GallerySubmission } from "./types";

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
  mountTracker: string;
  mobileSpecs?: string;
  shutterExposure: string;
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
    nicNumber?: string;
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
    nicNumber?: string;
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
  serviceUnavailable: boolean;
  userRole: AppRole;
  assignedTrack: CompetitionTrack | null;
  competitorProfile: CompetitorProfile | null;
  submissions: GallerySubmission[];
  mySubmissions: GallerySubmission[];
  votedIds: string[];
  phaseOverride: SiteMode | null;
  votingOpen: boolean;
  refreshData: () => Promise<void>;
  signOut: () => Promise<void>;
  lockAccountTrack: (track: CompetitionTrack) => Promise<void>;
  submitEntry: (input: SubmitEntryInput) => Promise<GallerySubmission>;
  updateEntry: (
    submissionId: string,
    input: UpdateEntryInput
  ) => Promise<GallerySubmission>;
  withdrawSubmission: (id: string) => Promise<void>;
  toggleVote: (
    id: string
  ) => Promise<{ ok: boolean; requiresAuth?: boolean; error?: string }>;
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
  const config = getSupabasePublicConfig();
  if (!config) return "";
  return `${config.url}/storage/v1/object/public/submissions-public/${path}`;
}

export function LuminaProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const gallerySeqRef = useRef(0);
  const userSeqRef = useRef(0);
  const lastAuthUserIdRef = useRef<string | null | undefined>(undefined);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  const [userRole, setUserRole] = useState<AppRole>("competitor");
  const [competitorProfile, setCompetitorProfile] =
    useState<CompetitorProfile | null>(null);
  const [submissions, setSubmissions] = useState<GallerySubmission[]>([]);
  const [mySubmissions, setMySubmissions] = useState<GallerySubmission[]>([]);
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [phaseOverride, setPhaseOverrideState] = useState<SiteMode | null>(
    null
  );
  const [votingOpen, setVotingOpen] = useState(false);

  const mapPrivateSubmission = useCallback(
    (
      row: Record<string, unknown>,
      compName: string,
      compAff: string
    ): GallerySubmission => {
      const files =
        (row.submission_files as
          | {
              file_kind: string;
              storage_path: string;
              width_px?: number | null;
              height_px?: number | null;
              file_size_bytes?: number | null;
            }[]
          | undefined) ?? [];
      const processed = files.find((f) => f.file_kind === "PROCESSED");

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
        cameraModel: String(row.camera_model),
        opticsModel: String(row.optics_model ?? ""),
        mountTracker: String(row.mount_tracker ?? ""),
        mobileSpecs: (row.mobile_specs as string | null) ?? "",
        shutterExposure: String(row.shutter_exposure),
        processingSoftware: String(row.processing_software ?? ""),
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

  const loadPublicGallery = useCallback(async (bypassCache = false) => {
    const seq = ++gallerySeqRef.current;
    setDataLoading(true);
    try {
      const galleryRes = await fetch(
        "/api/gallery",
        bypassCache ? { cache: "no-store" } : undefined
      );

      if (seq !== gallerySeqRef.current) return;

      if (!galleryRes.ok) {
        setServiceUnavailable(true);
        return;
      }

      const galleryData = (await galleryRes.json()) as {
        siteMode?: SiteMode | null;
        votingOpen?: boolean;
        submissions?: GallerySubmission[];
      };

      if (seq !== gallerySeqRef.current) return;

      setServiceUnavailable(false);
      setPhaseOverrideState(normalizeSiteMode(galleryData.siteMode ?? null));
      setVotingOpen(Boolean(galleryData.votingOpen));
      setSubmissions(galleryData.submissions ?? []);
    } catch (err) {
      console.error("[LuminaProvider loadPublicGallery]", err);
      if (seq === gallerySeqRef.current) {
        setServiceUnavailable(true);
      }
    } finally {
      if (seq === gallerySeqRef.current) {
        setDataLoading(false);
      }
    }
  }, []);

  const loadUserData = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        userSeqRef.current++;
        setUserRole("competitor");
        setCompetitorProfile(null);
        setMySubmissions([]);
        setVotedIds([]);
        return;
      }

      if (!supabase) {
        setServiceUnavailable(true);
        return;
      }

      const seq = ++userSeqRef.current;
      try {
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
              "*, submission_files(file_kind, storage_path, width_px, height_px, file_size_bytes)"
            )
            .eq("competitor_id", currentUser.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("public_votes")
            .select("submission_id")
            .eq("voter_key", currentUser.id),
        ]);

        if (seq !== userSeqRef.current) return;

        const role: AppRole =
          roleRes.data?.role === "admin" ? "admin" : "competitor";
        setUserRole(role);

        const meta = (currentUser.user_metadata ?? {}) as Record<
          string,
          unknown
        >;
        const metaTrackRaw =
          typeof meta.selected_track === "string"
            ? meta.selected_track.toUpperCase()
            : null;
        const metaTrack: CompetitionTrack | null =
          metaTrackRaw === "YOUNG" || metaTrackRaw === "OPEN"
            ? metaTrackRaw
            : null;

        let resolvedProfile: CompetitorProfile | null = null;

        if (profileRes.data) {
          resolvedProfile = {
            id: profileRes.data.id,
            fullName: profileRes.data.full_name,
            dateOfBirth: profileRes.data.date_of_birth,
            affiliation: profileRes.data.affiliation ?? "",
            whatsappPhone: profileRes.data.whatsapp_phone,
            email: profileRes.data.email,
            district: profileRes.data.district,
            nicNumber: profileRes.data.nic_number ?? "",
            lockedTrack: profileRes.data.locked_track ?? metaTrack ?? null,
          };

          if (!profileRes.data.locked_track && metaTrack) {
            await supabase
              .from("competitors")
              .update({
                locked_track: metaTrack,
                updated_at: new Date().toISOString(),
              })
              .eq("id", currentUser.id);
          }
        } else if (
          typeof meta.full_name === "string" &&
          meta.full_name.trim() &&
          typeof meta.date_of_birth === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(meta.date_of_birth) &&
          typeof meta.whatsapp_phone === "string" &&
          meta.whatsapp_phone.trim() &&
          typeof meta.district === "string" &&
          meta.district.trim()
        ) {
          const fallbackProfile: CompetitorProfile = {
            id: currentUser.id,
            fullName: meta.full_name.trim(),
            dateOfBirth: meta.date_of_birth,
            affiliation:
              typeof meta.affiliation === "string"
                ? meta.affiliation.trim()
                : "",
            whatsappPhone: meta.whatsapp_phone.trim(),
            email: currentUser.email ?? "",
            district: meta.district.trim(),
            nicNumber: "",
            lockedTrack: metaTrack,
          };

          await supabase.from("competitors").upsert(
            {
              id: currentUser.id,
              full_name: fallbackProfile.fullName,
              date_of_birth: fallbackProfile.dateOfBirth,
              affiliation: fallbackProfile.affiliation,
              whatsapp_phone: fallbackProfile.whatsappPhone,
              email: fallbackProfile.email,
              district: fallbackProfile.district,
              locked_track: fallbackProfile.lockedTrack,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );

          resolvedProfile = fallbackProfile;
        }

        if (seq !== userSeqRef.current) return;

        setCompetitorProfile(resolvedProfile);
        setVotedIds((myVotesRes.data ?? []).map((v) => v.submission_id));
        setMySubmissions(
          (mySubsRes.data ?? []).map((row) =>
            mapPrivateSubmission(
              row as Record<string, unknown>,
              resolvedProfile?.fullName ?? currentUser.email ?? "Competitor",
              resolvedProfile?.affiliation ?? ""
            )
          )
        );
      } catch (err) {
        console.error("[LuminaProvider loadUserData]", err);
      }
    },
    [supabase, mapPrivateSubmission]
  );

  const loadData = useCallback(
    async (currentUser: User | null, bypassCache = false) => {
      await Promise.all([
        loadPublicGallery(bypassCache),
        loadUserData(currentUser),
      ]);
    },
    [loadPublicGallery, loadUserData]
  );

  useEffect(() => {
    void loadPublicGallery(false);

    if (!supabase) {
      setServiceUnavailable(true);
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        const current = data.user ?? null;
        lastAuthUserIdRef.current = current?.id ?? null;
        setUser(current);
        setAuthLoading(false);
        if (current) {
          void loadUserData(current);
        }
      })
      .catch(() => {
        if (!mounted) return;
        lastAuthUserIdRef.current = null;
        setUser(null);
        setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") {
        return;
      }

      const nextUser = session?.user ?? null;
      const nextId = nextUser?.id ?? null;

      setUser(nextUser);
      setAuthLoading(false);

      if (event === "SIGNED_OUT") {
        lastAuthUserIdRef.current = null;
        userSeqRef.current++;
        setUserRole("competitor");
        setCompetitorProfile(null);
        setMySubmissions([]);
        setVotedIds([]);
        return;
      }

      if (
        event === "USER_UPDATED" ||
        event === "PASSWORD_RECOVERY" ||
        nextId !== lastAuthUserIdRef.current
      ) {
        lastAuthUserIdRef.current = nextId;
        void loadUserData(nextUser);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadPublicGallery, loadUserData]);

  const refreshData = useCallback(async () => {
    await loadData(user, true);
  }, [loadData, user]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  const assignedTrack = useMemo<CompetitionTrack | null>(() => {
    if (competitorProfile?.lockedTrack) return competitorProfile.lockedTrack;
    const metaTrack =
      typeof user?.user_metadata?.selected_track === "string"
        ? user.user_metadata.selected_track.toUpperCase()
        : null;
    if (metaTrack === "YOUNG" || metaTrack === "OPEN") return metaTrack;
    const firstActive = mySubmissions.find((s) => s.status !== "WITHDRAWN");
    return firstActive?.track ?? null;
  }, [competitorProfile, user, mySubmissions]);

  const lockAccountTrack = useCallback(
    async (track: CompetitionTrack) => {
      if (!supabase || !user) {
        throw new Error("Please sign in first.");
      }

      const { error: metaErr } = await supabase.auth.updateUser({
        data: { selected_track: track },
      });
      if (metaErr) {
        console.error("[lockAccountTrack meta]", metaErr.message);
        throw new Error(GENERIC_CONTACT_ERROR);
      }

      if (competitorProfile) {
        const { error: dbErr } = await supabase
          .from("competitors")
          .update({
            locked_track: track,
            updated_at: new Date().toISOString(),
          })
          .eq("id", user.id);
        if (dbErr) {
          console.error("[lockAccountTrack db]", dbErr.message);
          throw new Error(toUserErrorMessage(dbErr));
        }
      }

      await loadData(user);
    },
    [supabase, user, competitorProfile, loadData]
  );

  const getMyQuota = useCallback(
    (
      track: CompetitionTrack,
      category?: SubmissionCategory,
      excludeSubmissionId?: string
    ) => {
      const active = mySubmissions.filter(
        (s) => s.status !== "WITHDRAWN" && s.id !== excludeSubmissionId
      );
      const lockedTrack = assignedTrack;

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
    [mySubmissions, assignedTrack]
  );

  const getCategoryQuotas = useCallback((): CategoryQuotaSummary => {
    const active = mySubmissions.filter((s) => s.status !== "WITHDRAWN");
    const lockedTrack = assignedTrack;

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
  }, [mySubmissions, assignedTrack]);

  const submitEntry = useCallback(
    async (input: SubmitEntryInput): Promise<GallerySubmission> => {
      if (!supabase || !user) {
        throw new Error("Please sign in before submitting an entry.");
      }

      input.onProgress?.("Saving competitor profile...", 10);

      const profileRecord: Record<string, unknown> = {
        id: user.id,
        full_name: input.profile.fullName,
        date_of_birth: input.profile.dateOfBirth,
        affiliation: input.profile.affiliation ?? "",
        whatsapp_phone: input.profile.whatsappPhone,
        email: user.email ?? "",
        district: input.profile.district,
        locked_track: assignedTrack ?? input.entry.track,
        updated_at: new Date().toISOString(),
      };
      if (input.profile.nicNumber?.trim()) {
        profileRecord.nic_number = input.profile.nicNumber.trim().toUpperCase();
      }

      const { error: profileErr } = await supabase
        .from("competitors")
        .upsert(profileRecord, { onConflict: "id" });

      if (profileErr) {
        console.error("[submitEntry profile]", profileErr.message);
        throw new Error(toUserErrorMessage(profileErr));
      }

      const submissionId = crypto.randomUUID();
      const processedPath = `${user.id}/${submissionId}/processed.jpg`;

      input.onProgress?.("Uploading final JPEG photograph...", 35);
      const { error: procUploadErr } = await supabase.storage
        .from("submissions-public")
        .upload(processedPath, input.processedFile, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (procUploadErr) {
        console.error("[submitEntry upload]", procUploadErr.message);
        throw new Error(GENERIC_CONTACT_ERROR);
      }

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
          optics_model: input.entry.opticsModel ?? "",
          mount_tracker: input.entry.mountTracker ?? "",
          mobile_specs: input.entry.mobileSpecs || null,
          shutter_exposure: input.entry.shutterExposure,
          processing_software: input.entry.processingSoftware ?? "",
          processing_notes: input.entry.processingNotes ?? "",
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
        if (subErr) console.error("[submitEntry insert]", subErr.message);
        throw new Error(toUserErrorMessage(subErr));
      }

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
        console.error("[submitEntry files]", filesErr.message);
        throw new Error(GENERIC_CONTACT_ERROR);
      }

      input.onProgress?.("Submission complete!", 100);
      await loadData(user);

      return mapPrivateSubmission(
        {
          ...createdSub,
          submission_files: [
            {
              file_kind: "PROCESSED",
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
    [supabase, user, assignedTrack, loadData, mapPrivateSubmission]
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

      const updateProfileRecord: Record<string, unknown> = {
        id: user.id,
        full_name: input.profile.fullName,
        date_of_birth: input.profile.dateOfBirth,
        affiliation: input.profile.affiliation ?? "",
        whatsapp_phone: input.profile.whatsappPhone,
        email: user.email ?? "",
        district: input.profile.district,
        locked_track: assignedTrack ?? input.entry.track,
        updated_at: new Date().toISOString(),
      };
      if (input.profile.nicNumber?.trim()) {
        updateProfileRecord.nic_number = input.profile.nicNumber
          .trim()
          .toUpperCase();
      }

      const { error: profileErr } = await supabase
        .from("competitors")
        .upsert(updateProfileRecord, { onConflict: "id" });

      if (profileErr) {
        console.error("[updateEntry profile]", profileErr.message);
        throw new Error(toUserErrorMessage(profileErr));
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
          console.error("[updateEntry upload]", uploadErr.message);
          throw new Error(GENERIC_CONTACT_ERROR);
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
          optics_model: input.entry.opticsModel ?? "",
          mount_tracker: input.entry.mountTracker ?? "",
          mobile_specs: input.entry.mobileSpecs || null,
          shutter_exposure: input.entry.shutterExposure,
          processing_software: input.entry.processingSoftware ?? "",
          processing_notes: input.entry.processingNotes ?? "",
          status: "PENDING_VERIFICATION",
          updated_at: new Date().toISOString(),
        })
        .eq("id", submissionId)
        .eq("competitor_id", user.id)
        .select(
          "*, submission_files(file_kind, storage_path, width_px, height_px, file_size_bytes)"
        )
        .single();

      if (updateErr || !updatedSub) {
        if (newProcessedPath) {
          await supabase.storage
            .from("submissions-public")
            .remove([newProcessedPath]);
        }
        if (updateErr) console.error("[updateEntry update]", updateErr.message);
        throw new Error(toUserErrorMessage(updateErr));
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
          console.error("[updateEntry files]", fileUpsertErr.message);
          throw new Error(GENERIC_CONTACT_ERROR);
        }
      }

      input.onProgress?.("Changes saved!", 100);
      await loadData(user);

      const finalSubRow: Record<string, unknown> =
        newProcessedPath && input.processedFile
          ? {
              ...updatedSub,
              submission_files: [
                {
                  file_kind: "PROCESSED",
                  storage_path: newProcessedPath,
                  width_px: input.imageWidth ?? null,
                  height_px: input.imageHeight ?? null,
                  file_size_bytes: input.processedFile.size,
                },
              ],
            }
          : (updatedSub as Record<string, unknown>);

      return mapPrivateSubmission(
        finalSubRow,
        input.profile.fullName,
        input.profile.affiliation
      );
    },
    [supabase, user, assignedTrack, loadData, mapPrivateSubmission]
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
        console.error("[withdrawSubmission]", error.message);
        throw new Error(toUserErrorMessage(error));
      }
      await loadData(user);
    },
    [supabase, user, loadData]
  );

  const toggleVote = useCallback(
    async (
      id: string
    ): Promise<{ ok: boolean; requiresAuth?: boolean; error?: string }> => {
      if (!votingOpen) {
        return { ok: false, error: "Public voting is currently closed." };
      }
      if (!supabase) return { ok: false, error: GENERIC_CONTACT_ERROR };
      if (!user) return { ok: false, requiresAuth: true };

      const already = votedIds.includes(id);
      if (already) {
        const { error } = await supabase
          .from("public_votes")
          .delete()
          .eq("submission_id", id)
          .eq("voter_key", user.id);
        if (error) {
          console.error("[toggleVote delete]", error.message);
          return { ok: false, error: GENERIC_CONTACT_ERROR };
        }
        setVotedIds((prev) => prev.filter((item) => item !== id));
        setSubmissions((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, votes: Math.max(0, item.votes - 1) }
              : item
          )
        );
      } else {
        const { error } = await supabase.from("public_votes").insert({
          submission_id: id,
          voter_key: user.id,
        });
        if (error) {
          console.error("[toggleVote insert]", error.message);
          return { ok: false, error: GENERIC_CONTACT_ERROR };
        }
        setVotedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setSubmissions((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, votes: item.votes + 1 } : item
          )
        );
      }

      return { ok: true };
    },
    [supabase, user, votedIds, votingOpen]
  );

  const value = useMemo<LuminaContextValue>(
    () => ({
      user,
      authLoading,
      dataLoading,
      serviceUnavailable,
      userRole,
      assignedTrack,
      competitorProfile,
      submissions,
      mySubmissions,
      votedIds,
      phaseOverride,
      votingOpen,
      refreshData,
      signOut,
      lockAccountTrack,
      submitEntry,
      updateEntry,
      withdrawSubmission,
      toggleVote,
      getMyQuota,
      getCategoryQuotas,
    }),
    [
      user,
      authLoading,
      dataLoading,
      serviceUnavailable,
      userRole,
      assignedTrack,
      competitorProfile,
      submissions,
      mySubmissions,
      votedIds,
      phaseOverride,
      votingOpen,
      refreshData,
      signOut,
      lockAccountTrack,
      submitEntry,
      updateEntry,
      withdrawSubmission,
      toggleVote,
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
