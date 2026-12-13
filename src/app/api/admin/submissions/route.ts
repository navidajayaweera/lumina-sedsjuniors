import { NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/auth/adminSession";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
} from "@/lib/competition/constants";
import type { CompetitionPhase } from "@/lib/competition/phase";
import type { GallerySubmission, JudgeMark } from "@/lib/data/types";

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

  const [subsRes, settingsRes, annRes, webRes, marksRes] = await Promise.all([
    adminClient
      .from("submissions")
      .select(
        "*, competitors(full_name, email, whatsapp_phone, affiliation), submission_files(file_kind, storage_path, storage_bucket, width_px, height_px, file_size_bytes)"
      )
      .order("created_at", { ascending: false }),
    adminClient
      .from("competition_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle(),
    adminClient
      .from("announcements")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false }),
    adminClient
      .from("webinars")
      .select("*")
      .order("display_order", { ascending: true }),
    adminClient.from("judge_scores").select("*"),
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

  const judgeMarks: Record<string, JudgeMark> = {};
  for (const m of marksRes.data ?? []) {
    if (session.userId && m.judge_id !== session.userId && session.role !== "admin") {
      continue;
    }
    judgeMarks[m.submission_id] = {
      submissionId: m.submission_id,
      technicalQuality: Number(m.technical_quality ?? 0),
      processingSkill: Number(m.processing_skill ?? 0),
      compositionAesthetics: Number(m.composition_aesthetics ?? 0),
      scientificValue: Number(m.scientific_value ?? 0),
      workflowAuthenticity: Number(m.workflow_authenticity ?? 0),
      comments: m.comments ?? "",
    };
  }

  return NextResponse.json({
    session: {
      email: session.email,
      role: session.role,
      mode: session.mode,
    },
    submissions,
    judgeMarks,
    phaseOverride:
      (settingsRes.data?.phase_override as CompetitionPhase | null) ?? null,
    announcements: (annRes.data ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      tag: a.tag,
      isPinned: Boolean(a.is_pinned),
      ctaLabel: a.cta_label ?? undefined,
      ctaHref: a.cta_href ?? undefined,
      publishedAt: String(a.published_at ?? "").slice(0, 10),
    })),
    webinars: (webRes.data ?? []).map((w) => ({
      id: w.id,
      moduleCode: w.module_code,
      title: w.title,
      description: w.description,
      scheduledStart: w.scheduled_start ?? null,
      scheduledEnd: w.scheduled_end ?? null,
      status: w.status,
      zoomUrl: w.zoom_url ?? null,
      youtubeReplayUrl: w.youtube_replay_url ?? null,
      speakerNames: [],
      displayOrder: w.display_order ?? 0,
    })),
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
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }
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

  if (action === "score") {
    const mark = body.mark as JudgeMark | undefined;
    if (!mark?.submissionId) {
      return NextResponse.json(
        { error: "Missing marksheet payload." },
        { status: 400 }
      );
    }

    let judgeId = session.userId;
    if (!judgeId) {
      // Find any registered admin/judge user in auth to attach the score cleanly
      const { data: staffRole } = await adminClient
        .from("user_roles")
        .select("user_id")
        .in("role", ["admin", "judge"])
        .limit(1)
        .maybeSingle();
      judgeId = staffRole?.user_id;
    }

    if (!judgeId) {
      const { data: usersPage } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 1,
      });
      judgeId = usersPage?.users?.[0]?.id;
    }

    if (!judgeId) {
      return NextResponse.json(
        {
          error:
            "At least one Supabase Auth account must exist to save a judge marksheet.",
        },
        { status: 400 }
      );
    }

    const { error } = await adminClient.from("judge_scores").upsert(
      {
        submission_id: mark.submissionId,
        judge_id: judgeId,
        technical_quality: Math.min(25, Math.max(0, Number(mark.technicalQuality))),
        processing_skill: Math.min(25, Math.max(0, Number(mark.processingSkill))),
        composition_aesthetics: Math.min(
          20,
          Math.max(0, Number(mark.compositionAesthetics))
        ),
        scientific_value: Math.min(15, Math.max(0, Number(mark.scientificValue))),
        workflow_authenticity: Math.min(
          15,
          Math.max(0, Number(mark.workflowAuthenticity))
        ),
        comments: mark.comments?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "submission_id,judge_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  }

  if (action === "phase") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }

    const rawPhase = body.phaseOverride;
    const validPhases: (CompetitionPhase | null)[] = [
      null,
      "PRE_LAUNCH",
      "SUBMISSIONS_OPEN",
      "CLOSING_SOON",
      "VOTING_AND_JUDGING",
      "RESULTS_AWAITING",
      "RESULTS_PUBLISHED",
      "ARCHIVED",
    ];
    const phaseOverride =
      rawPhase === null || rawPhase === "" ? null : (String(rawPhase) as CompetitionPhase);
    if (!validPhases.includes(phaseOverride)) {
      return NextResponse.json(
        { error: "Invalid competition phase." },
        { status: 400 }
      );
    }

    const { error } = await adminClient
      .from("competition_settings")
      .update({
        phase_override: phaseOverride,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, phaseOverride });
  }

  if (action === "announcement") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }
    const title = String(body.title ?? "").trim();
    const content = String(body.body ?? "").trim();
    const tag = String(body.tag ?? "SUBMISSIONS");
    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and body are required." },
        { status: 400 }
      );
    }

    const { error } = await adminClient.from("announcements").insert({
      title,
      body: content,
      tag,
      is_pinned: Boolean(body.isPinned),
      cta_label: typeof body.ctaLabel === "string" ? body.ctaLabel : null,
      cta_href: typeof body.ctaHref === "string" ? body.ctaHref : null,
      created_by: session.userId ?? null,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "webinar") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }
    const id = String(body.id ?? "");
    const patch = (body.patch ?? {}) as Record<string, unknown>;
    const dbPatch: Record<string, unknown> = {};
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.zoomUrl !== undefined) dbPatch.zoom_url = patch.zoomUrl || null;
    if (patch.youtubeReplayUrl !== undefined) {
      dbPatch.youtube_replay_url = patch.youtubeReplayUrl || null;
    }

    const { error } = await adminClient
      .from("webinars")
      .update(dbPatch)
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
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
