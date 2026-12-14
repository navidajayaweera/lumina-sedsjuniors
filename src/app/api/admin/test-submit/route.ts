import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/adminSession";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  MAX_PROCESSED_BYTES,
  type CompetitionTrack,
  type SubmissionCategory,
} from "@/lib/competition/constants";
import { getSupabasePublicConfig, isUuid, safeExternalUrl } from "@/lib/env";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const ALLOWED_TEST_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function getPublicUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const config = getSupabasePublicConfig();
  if (!config) return "";
  return `${config.url}/storage/v1/object/public/submissions-public/${path}`;
}

/**
 * Admin-only testing endpoint that lets an authenticated Admin submit or update
 * a test entry bypassing content/type/window/quota validation checks.
 */
export async function POST(request: Request) {
  const adminSession = await getVerifiedAdminSession();
  if (!adminSession.authenticated) {
    return NextResponse.json(
      { error: "Admin session required for validation override." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const adminClient = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!adminClient || !supabase) {
    return NextResponse.json(
      { error: "Something went wrong. Please contact the technical team." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in with an admin account first." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const rawPayload = formData.get("payload");
  if (typeof rawPayload !== "string") {
    return NextResponse.json(
      { error: "Missing payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  let payload: {
    submissionId?: string | null;
    profile?: {
      fullName?: string;
      dateOfBirth?: string;
      affiliation?: string;
      whatsappPhone?: string;
      district?: string;
      nicNumber?: string;
    };
    entry?: {
      track?: CompetitionTrack;
      category?: SubmissionCategory;
      subjectTag?: string;
      title?: string;
      description?: string;
      captureDate?: string;
      captureDatesExtra?: string;
      captureLocation?: string;
      skyConditions?: string;
      mostPopularOptIn?: boolean;
      isMobileCapture?: boolean;
      astroprocessorOptIn?: boolean;
      rawDriveUrl?: string;
      cameraModel?: string;
      opticsModel?: string;
      mountTracker?: string;
      mobileSpecs?: string;
      shutterExposure?: string;
      processingSoftware?: string;
      processingNotes?: string;
    };
    imageWidth?: number;
    imageHeight?: number;
  };

  try {
    payload = JSON.parse(rawPayload);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const profile = payload.profile ?? {};
  const entry = payload.entry ?? {};

  const isEdit = Boolean(payload.submissionId);
  if (isEdit && !isUuid(payload.submissionId)) {
    return NextResponse.json(
      { error: "Invalid submission ID." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const track: CompetitionTrack = entry.track === "YOUNG" ? "YOUNG" : "OPEN";
  const validOpenCategories: SubmissionCategory[] = [
    "DEEP_SKY",
    "SOLAR_SYSTEM",
    "NIGHTSCAPES",
    "PEOPLE_AND_SPACE",
  ];
  const category: SubmissionCategory =
    track === "YOUNG"
      ? "YOUNG_GENERAL"
      : entry.category && validOpenCategories.includes(entry.category)
        ? entry.category
        : "DEEP_SKY";

  const dob =
    profile.dateOfBirth && /^\d{4}-\d{2}-\d{2}$/.test(profile.dateOfBirth)
      ? profile.dateOfBirth
      : track === "YOUNG"
        ? "2010-01-01"
        : "2000-01-01";

  const captureDate =
    entry.captureDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.captureDate) &&
    entry.captureDate >= "2026-01-01" &&
    entry.captureDate <= "2026-12-31"
      ? entry.captureDate
      : "2026-12-15";

  const sanitizedDriveUrl =
    safeExternalUrl(entry.rawDriveUrl) ??
    "https://drive.google.com/drive/folders/admin-test";

  const testProfileRecord: Record<string, unknown> = {
    id: user.id,
    full_name: profile.fullName?.trim() || "Admin Test Competitor",
    date_of_birth: dob,
    affiliation: profile.affiliation?.trim() || "",
    whatsapp_phone: profile.whatsappPhone?.trim() || "+94770000000",
    email: user.email ?? adminSession.email,
    district: profile.district?.trim() || "Colombo",
    updated_at: new Date().toISOString(),
  };
  if (profile.nicNumber?.trim()) {
    testProfileRecord.nic_number = profile.nicNumber.trim().toUpperCase();
  }

  const { error: profileErr } = await adminClient
    .from("competitors")
    .upsert(testProfileRecord, { onConflict: "id" });

  if (profileErr) {
    console.error("[admin/test-submit profile]", profileErr.message);
    return NextResponse.json(
      { error: "Profile save failed." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const file = formData.get("file");
  const submissionId = payload.submissionId || crypto.randomUUID();

  let uploadedPath: string | null = null;
  let uploadedSize = 0;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PROCESSED_BYTES) {
      return NextResponse.json(
        { error: "Uploaded test image exceeds the 4 MB bucket limit." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (file.type && !ALLOWED_TEST_IMAGE_MIMES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        { error: "Unsupported image type. Upload a JPEG, PNG, or WebP file." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    uploadedPath = `${user.id}/${submissionId}/processed-${Date.now()}.jpg`;
    uploadedSize = file.size;
    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadErr } = await adminClient.storage
      .from("submissions-public")
      .upload(uploadedPath, Buffer.from(arrayBuffer), {
        contentType: "image/jpeg",
        upsert: true,
      });

    if (uploadErr) {
      console.error("[admin/test-submit upload]", uploadErr.message);
      return NextResponse.json(
        { error: "Image upload failed." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }
  } else if (!isEdit) {
    return NextResponse.json(
      { error: "Select an image file to test upload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const rowValues = {
    track,
    category,
    subject_tag:
      entry.subjectTag?.trim() || (track === "YOUNG" ? "Young General" : "Open"),
    title: entry.title?.trim() || "Admin Test Submission",
    description: entry.description?.trim() || "Admin override test entry.",
    capture_date: captureDate,
    capture_dates_extra: entry.captureDatesExtra?.trim() || null,
    capture_location: entry.captureLocation?.trim() || "Colombo",
    sky_conditions: entry.skyConditions?.trim() || "Test conditions",
    district: profile.district?.trim() || "Colombo",
    most_popular_opt_in: Boolean(entry.mostPopularOptIn),
    is_mobile_capture: Boolean(entry.isMobileCapture),
    astroprocessor_opt_in: Boolean(entry.astroprocessorOptIn),
    raw_drive_url: sanitizedDriveUrl,
    camera_model: entry.cameraModel?.trim() || "Test Camera",
    optics_model: entry.opticsModel?.trim() || "",
    mount_tracker: entry.mountTracker?.trim() || "",
    mobile_specs: entry.mobileSpecs?.trim() || null,
    shutter_exposure: entry.shutterExposure?.trim() || "10s",
    processing_software: entry.processingSoftware?.trim() || "",
    processing_notes: entry.processingNotes?.trim() || "",
    status: "PENDING_VERIFICATION",
    updated_at: new Date().toISOString(),
  };

  let savedRow: Record<string, unknown> | null = null;
  if (isEdit) {
    const { data, error } = await adminClient
      .from("submissions")
      .update(rowValues)
      .eq("id", submissionId)
      .eq("competitor_id", user.id)
      .select("*, submission_files(file_kind, storage_path)")
      .single();
    if (error || !data) {
      if (uploadedPath) {
        await adminClient.storage
          .from("submissions-public")
          .remove([uploadedPath]);
      }
      console.error("[admin/test-submit update]", error?.message);
      return NextResponse.json(
        { error: "Update failed." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }
    savedRow = data as Record<string, unknown>;
  } else {
    const { data, error } = await adminClient
      .from("submissions")
      .insert({
        id: submissionId,
        entry_code: "",
        competitor_id: user.id,
        ethics_original_ack: true,
        ethics_no_ai_ack: true,
        ethics_license_ack: true,
        ...rowValues,
      })
      .select("*")
      .single();
    if (error || !data) {
      if (uploadedPath) {
        await adminClient.storage
          .from("submissions-public")
          .remove([uploadedPath]);
      }
      console.error("[admin/test-submit insert]", error?.message);
      return NextResponse.json(
        { error: "Insert failed." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }
    savedRow = data as Record<string, unknown>;
  }

  if (uploadedPath) {
    const { error: fileUpsertErr } = await adminClient
      .from("submission_files")
      .upsert(
        {
          submission_id: String(savedRow.id),
          file_kind: "PROCESSED",
          storage_bucket: "submissions-public",
          storage_path: uploadedPath,
          mime_type: "image/jpeg",
          file_size_bytes: uploadedSize,
          width_px: payload.imageWidth || null,
          height_px: payload.imageHeight || null,
        },
        { onConflict: "submission_id,file_kind" }
      );

    if (fileUpsertErr) {
      console.error("[admin/test-submit file upsert]", fileUpsertErr.message);
      return NextResponse.json(
        { error: "Submission saved, but image metadata failed to save." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }
  }

  const existingFiles =
    (savedRow.submission_files as
      | { file_kind: string; storage_path: string }[]
      | undefined) ?? [];
  const existingProcessedPath = existingFiles.find(
    (f) => f.file_kind === "PROCESSED"
  )?.storage_path;

  return NextResponse.json(
    {
      ok: true,
      submission: {
        id: String(savedRow.id),
        entryCode: String(savedRow.entry_code),
        title: String(savedRow.title),
        track: savedRow.track,
        rawDriveUrl: savedRow.raw_drive_url,
        imageUrl: getPublicUrl(uploadedPath ?? existingProcessedPath),
        status: savedRow.status,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
}
