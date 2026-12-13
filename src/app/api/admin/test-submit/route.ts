import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/adminSession";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type {
  CompetitionTrack,
  SubmissionCategory,
} from "@/lib/competition/constants";

function getPublicUrl(path: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return "";
  return `${baseUrl}/storage/v1/object/public/submissions-public/${path}`;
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
      { status: 401 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!adminClient || !supabase) {
    return NextResponse.json(
      { error: "Supabase service credentials are not configured." },
      { status: 500 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in with a competitor account on /submit first." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data." },
      { status: 400 }
    );
  }

  const rawPayload = formData.get("payload");
  if (typeof rawPayload !== "string") {
    return NextResponse.json({ error: "Missing payload." }, { status: 400 });
  }

  let payload: {
    submissionId?: string | null;
    profile: {
      fullName?: string;
      dateOfBirth?: string;
      affiliation?: string;
      whatsappPhone?: string;
      district?: string;
    };
    entry: {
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
      focalLengthMm?: string;
      mountTracker?: string;
      guideScope?: string;
      guideCamera?: string;
      mobileSpecs?: string;
      iso?: string;
      shutterExposure?: string;
      totalIntegrationTime?: string;
      apertureF?: string;
      isStacked?: boolean;
      lightsCount?: string;
      darksCount?: string;
      biasesCount?: string;
      flatsCount?: string;
      darkFlatsCount?: string;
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
      { status: 400 }
    );
  }

  const track: CompetitionTrack =
    payload.entry.track === "YOUNG" ? "YOUNG" : "OPEN";
  const category: SubmissionCategory =
    track === "YOUNG"
      ? "YOUNG_GENERAL"
      : payload.entry.category && payload.entry.category !== "YOUNG_GENERAL"
      ? payload.entry.category
      : "DEEP_SKY";

  // Safe fallbacks so admin testing never fails on empty fields
  const dob =
    payload.profile.dateOfBirth && /^\d{4}-\d{2}-\d{2}$/.test(payload.profile.dateOfBirth)
      ? payload.profile.dateOfBirth
      : track === "YOUNG"
      ? "2010-01-01"
      : "2000-01-01";

  const captureDate =
    payload.entry.captureDate &&
    payload.entry.captureDate >= "2026-01-01" &&
    payload.entry.captureDate <= "2026-12-31"
      ? payload.entry.captureDate
      : "2026-12-15";

  const { error: profileErr } = await adminClient.from("competitors").upsert(
    {
      id: user.id,
      full_name: payload.profile.fullName?.trim() || "Admin Test Competitor",
      date_of_birth: dob,
      affiliation: payload.profile.affiliation?.trim() || "SEDS Juniors Test",
      whatsapp_phone: payload.profile.whatsappPhone?.trim() || "+94770000000",
      email: user.email ?? adminSession.email,
      district: payload.profile.district?.trim() || "Colombo",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (profileErr) {
    return NextResponse.json(
      { error: `Profile save failed: ${profileErr.message}` },
      { status: 500 }
    );
  }

  const file = formData.get("file");
  const isEdit = Boolean(payload.submissionId);
  const submissionId = payload.submissionId || crypto.randomUUID();

  let uploadedPath: string | null = null;
  let uploadedSize = 0;

  if (file instanceof File && file.size > 0) {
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
      return NextResponse.json(
        { error: `Image upload failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }
  } else if (!isEdit) {
    return NextResponse.json(
      { error: "Select any image file to test upload." },
      { status: 400 }
    );
  }

  const rowValues = {
    track,
    category,
    subject_tag: payload.entry.subjectTag?.trim() || (track === "YOUNG" ? "Nightscapes" : "Open"),
    title: payload.entry.title?.trim() || "Admin Test Submission",
    description:
      payload.entry.description?.trim() || "Admin override test entry.",
    capture_date: captureDate,
    capture_dates_extra: payload.entry.captureDatesExtra?.trim() || null,
    capture_location: payload.entry.captureLocation?.trim() || "Colombo",
    sky_conditions: payload.entry.skyConditions?.trim() || "Test conditions",
    district: payload.profile.district?.trim() || "Colombo",
    most_popular_opt_in: Boolean(payload.entry.mostPopularOptIn),
    is_mobile_capture: Boolean(payload.entry.isMobileCapture),
    astroprocessor_opt_in: Boolean(payload.entry.astroprocessorOptIn),
    raw_drive_url:
      payload.entry.rawDriveUrl?.trim() ||
      "https://drive.google.com/drive/folders/admin-test",
    camera_model: payload.entry.cameraModel?.trim() || "Test Camera",
    optics_model: payload.entry.opticsModel?.trim() || "Test Lens",
    focal_length_mm: payload.entry.focalLengthMm?.trim() || "50 mm",
    mount_tracker: payload.entry.mountTracker?.trim() || "Fixed Tripod",
    guide_scope: payload.entry.guideScope?.trim() || null,
    guide_camera: payload.entry.guideCamera?.trim() || null,
    mobile_specs: payload.entry.mobileSpecs?.trim() || null,
    iso: payload.entry.iso?.trim() || "ISO 800",
    shutter_exposure: payload.entry.shutterExposure?.trim() || "10s",
    total_integration_time:
      payload.entry.totalIntegrationTime?.trim() || "10s",
    aperture_f: payload.entry.apertureF?.trim() || "f/2.8",
    is_stacked: Boolean(payload.entry.isStacked),
    lights_count: payload.entry.isStacked
      ? payload.entry.lightsCount?.trim() || "1"
      : null,
    darks_count: payload.entry.isStacked
      ? payload.entry.darksCount?.trim() || null
      : null,
    biases_count: payload.entry.isStacked
      ? payload.entry.biasesCount?.trim() || null
      : null,
    flats_count: payload.entry.isStacked
      ? payload.entry.flatsCount?.trim() || null
      : null,
    dark_flats_count: payload.entry.isStacked
      ? payload.entry.darkFlatsCount?.trim() || null
      : null,
    processing_software:
      payload.entry.processingSoftware?.trim() || "Test Software",
    processing_notes:
      payload.entry.processingNotes?.trim() || "Admin test workflow.",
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
      .select("*")
      .single();
    if (error || !data) {
      if (uploadedPath) {
        await adminClient.storage
          .from("submissions-public")
          .remove([uploadedPath]);
      }
      return NextResponse.json(
        { error: error?.message || "Update failed." },
        { status: 500 }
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
      return NextResponse.json(
        { error: error?.message || "Insert failed." },
        { status: 500 }
      );
    }
    savedRow = data as Record<string, unknown>;
  }

  if (uploadedPath) {
    await adminClient.from("submission_files").upsert(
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
  }

  return NextResponse.json({
    ok: true,
    submission: {
      id: String(savedRow.id),
      entryCode: String(savedRow.entry_code),
      title: String(savedRow.title),
      track: savedRow.track,
      rawDriveUrl: savedRow.raw_drive_url,
      imageUrl: uploadedPath ? getPublicUrl(uploadedPath) : "",
      status: savedRow.status,
    },
  });
}
