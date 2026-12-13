import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/adminSession";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
} from "@/lib/competition/constants";
import { normalizeSiteMode, type SiteMode } from "@/lib/competition/phase";
import type { GallerySubmission } from "@/lib/data/types";

function getPublicUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return "";
  return `${baseUrl}/storage/v1/object/public/submissions-public/${path}`;
}

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  const [subsRes, settingsRes] = await Promise.all([
    adminClient
      .from("submissions")
      .select(
        "*, competitors(full_name, email, whatsapp_phone, affiliation), submission_files(file_kind, storage_path, storage_bucket, width_px, height_px, file_size_bytes)"
      )
      .order("created_at", { ascending: false }),
    adminClient
      .from("competition_settings")
      .select("phase_override")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (subsRes.error) {
    return NextResponse.json(
      { error: subsRes.error.message },
      { status: 500 }
    );
  }

  const submissions: GallerySubmission[] = (subsRes.data ?? []).map((row) => {
    const comp = row.competitors as
      | {
          full_name?: string;
          email?: string;
          whatsapp_phone?: string;
          affiliation?: string;
        }
      | null
      | undefined;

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
      photographerName: comp?.full_name ?? "Competitor",
      photographerEmail: comp?.email ?? "",
      photographerPhone: comp?.whatsapp_phone ?? "",
      affiliation: comp?.affiliation ?? "",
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
  });

  return NextResponse.json({
    session: {
      email: session.email,
      role: session.role,
      mode: session.mode,
    },
    submissions,
    siteMode: normalizeSiteMode(settingsRes.data?.phase_override ?? null),
  });
}

export async function PATCH(request: Request) {
  const session = await getVerifiedAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const action = String(body.action ?? "");

  if (action === "moderate") {
    const id = String(body.id ?? "");
    const status = String(body.status ?? "") as SubmissionStatus;
    const note = typeof body.note === "string" ? body.note.trim() : null;

    const validStatuses: SubmissionStatus[] = [
      "PENDING_VERIFICATION",
      "APPROVED",
      "SHORTLISTED",
      "DISQUALIFIED",
      "WITHDRAWN",
    ];
    if (!id || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid submission ID or status." },
        { status: 400 }
      );
    }

    const { error } = await adminClient
      .from("submissions")
      .update({
        status,
        moderation_note: note || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await adminClient.from("audit_logs").insert({
      actor_id: session.userId ?? null,
      action: `MODERATE_${status}`,
      entity_type: "submission",
      entity_id: id,
      metadata: { moderation_note: note || null, actor_email: session.email },
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "mode") {
    const rawMode = body.siteMode;
    const validModes: (SiteMode | null)[] = [
      null,
      "PRE_SUBMISSION",
      "SUBMISSIONS_OPEN",
      "SUBMISSIONS_CLOSED",
      "ARCHIVE",
    ];
    const siteMode =
      rawMode === null || rawMode === ""
        ? null
        : (String(rawMode) as SiteMode);

    if (!validModes.includes(siteMode)) {
      return NextResponse.json({ error: "Invalid site mode." }, { status: 400 });
    }

    const { error } = await adminClient
      .from("competition_settings")
      .update({
        phase_override: siteMode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, siteMode });
  }

  if (action === "raw_url") {
    const storagePath = String(body.storagePath ?? "");
    if (!storagePath) {
      return NextResponse.json(
        { error: "Missing storagePath." },
        { status: 400 }
      );
    }
    const { data, error } = await adminClient.storage
      .from("submissions-raw-private")
      .createSignedUrl(storagePath, 300);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: error?.message ?? "Could not generate signed URL." },
        { status: 500 }
      );
    }
    return NextResponse.json({ signedUrl: data.signedUrl });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
