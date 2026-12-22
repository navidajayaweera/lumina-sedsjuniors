import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/adminSession";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getSupabasePublicConfig, isUuid } from "@/lib/env";
import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
} from "@/lib/competition/constants";
import { normalizeSiteMode, type SiteMode } from "@/lib/competition/phase";
import type { GallerySubmission } from "@/lib/data/types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function getPublicUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const config = getSupabasePublicConfig();
  if (!config) return "";
  return `${config.url}/storage/v1/object/public/submissions-public/${path}`;
}

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session.authenticated) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Something went wrong. Please contact the technical team." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const [subsRes, settingsRes] = await Promise.all([
    adminClient
      .from("submissions")
      .select(
        "*, competitors(full_name, email, whatsapp_phone, affiliation, nic_number), submission_files(file_kind, storage_path, width_px, height_px, file_size_bytes)"
      )
      .order("created_at", { ascending: false }),
    adminClient
      .from("competition_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  if (subsRes.error) {
    console.error("[admin/submissions GET]", subsRes.error.message);
    return NextResponse.json(
      { error: "Failed to load submissions." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const submissions: GallerySubmission[] = (subsRes.data ?? []).map((row) => {
    const comp = row.competitors as
      | {
          full_name?: string;
          email?: string;
          whatsapp_phone?: string;
          affiliation?: string;
          nic_number?: string | null;
        }
      | null
      | undefined;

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
      photographerName: comp?.full_name ?? "Competitor",
      photographerEmail: comp?.email ?? "",
      photographerPhone: comp?.whatsapp_phone ?? "",
      photographerNic: comp?.nic_number ?? "",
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
  });

  return NextResponse.json(
    {
      session: {
        email: session.email,
        role: session.role,
        mode: session.mode,
      },
      submissions,
      siteMode: normalizeSiteMode(settingsRes.data?.phase_override ?? null),
      votingOpen: Boolean(
        (settingsRes.data as { voting_open?: boolean } | null)?.voting_open
      ),
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function PATCH(request: Request) {
  const session = await getVerifiedAdminSession();
  if (!session.authenticated) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Something went wrong. Please contact the technical team." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const action = String(body.action ?? "");

  if (action === "moderate") {
    const id = String(body.id ?? "").trim();
    const status = String(body.status ?? "") as SubmissionStatus;
    const note =
      typeof body.note === "string" ? body.note.trim().slice(0, 1000) : null;

    const validStatuses: SubmissionStatus[] = [
      "PENDING_VERIFICATION",
      "APPROVED",
      "SHORTLISTED",
      "DISQUALIFIED",
      "WITHDRAWN",
    ];
    if (!isUuid(id) || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid submission ID or status." },
        { status: 400, headers: NO_STORE_HEADERS }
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
      console.error("[admin/submissions PATCH moderate]", error.message);
      return NextResponse.json(
        { error: "Failed to update submission status." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const { error: auditErr } = await adminClient.from("audit_logs").insert({
      actor_id: session.userId,
      action: `MODERATE_${status}`,
      entity_type: "submission",
      entity_id: id,
      metadata: { moderation_note: note || null, actor_email: session.email },
    });
    if (auditErr) {
      console.warn("[admin/submissions audit_log]", auditErr.message);
    }

    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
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
      return NextResponse.json(
        { error: "Invalid site mode." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { error } = await adminClient
      .from("competition_settings")
      .update({
        phase_override: siteMode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      console.error("[admin/submissions PATCH mode]", error.message);
      return NextResponse.json(
        { error: "Failed to update site mode." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, siteMode },
      { headers: NO_STORE_HEADERS }
    );
  }

  if (action === "voting") {
    if (typeof body.votingOpen !== "boolean") {
      return NextResponse.json(
        { error: "Invalid voting state." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const votingOpen = body.votingOpen;
    const { error } = await adminClient
      .from("competition_settings")
      .update({
        voting_open: votingOpen,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      console.error("[admin/submissions PATCH voting]", error.message);
      const isMissingColumn =
        error.code === "42703" || error.message.includes("voting_open");
      return NextResponse.json(
        {
          error: isMissingColumn
            ? "Database migration 0009_voting_toggle.sql has not been applied yet. Please run it in Supabase SQL Editor."
            : "Failed to update voting state.",
        },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const { error: auditErr } = await adminClient.from("audit_logs").insert({
      actor_id: session.userId,
      action: votingOpen ? "VOTING_STARTED" : "VOTING_STOPPED",
      entity_type: "competition_settings",
      entity_id: "1",
      metadata: { voting_open: votingOpen, actor_email: session.email },
    });
    if (auditErr) {
      console.warn("[admin/submissions audit_log]", auditErr.message);
    }

    return NextResponse.json(
      { ok: true, votingOpen },
      { headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    { error: "Unknown action." },
    { status: 400, headers: NO_STORE_HEADERS }
  );
}
