import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getSupabasePublicConfig, isUuid } from "@/lib/env";
import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
} from "@/lib/competition/constants";
import { normalizeSiteMode, type SiteMode } from "@/lib/competition/phase";
import type { GallerySubmission } from "@/lib/data/types";

const PUBLIC_SUBMISSION_SELECT = `
  id,
  entry_code,
  track,
  category,
  subject_tag,
  title,
  description,
  capture_date,
  capture_dates_extra,
  capture_location,
  sky_conditions,
  district,
  most_popular_opt_in,
  is_mobile_capture,
  astroprocessor_opt_in,
  camera_model,
  optics_model,
  mount_tracker,
  mobile_specs,
  shutter_exposure,
  processing_software,
  processing_notes,
  status,
  created_at,
  competitors(full_name, affiliation),
  submission_files(file_kind, storage_path, width_px, height_px, file_size_bytes),
  awards(award_title, placement, published, display_order)
`;

function getPublicImageUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const config = getSupabasePublicConfig();
  if (!config) return "";
  return `${config.url}/storage/v1/object/public/submissions-public/${path}`;
}

type RawPublicRow = Record<string, unknown>;

function mapPublicRow(
  row: RawPublicRow,
  voteCount: number
): GallerySubmission {
  const comp = row.competitors as
    | { full_name?: string; affiliation?: string }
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

  const awards =
    (row.awards as
      | {
          award_title: string;
          placement: GallerySubmission["awardPlacement"];
          published: boolean;
          display_order: number;
        }[]
      | undefined) ?? [];
  const publishedAward = awards
    .filter((a) => a.published)
    .sort((a, b) => a.display_order - b.display_order)[0];

  return {
    id: String(row.id),
    entryCode: String(row.entry_code),
    photographerName: comp?.full_name ?? "Competitor",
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
    imageUrl: getPublicImageUrl(processed?.storage_path),
    imageWidth: processed?.width_px ?? undefined,
    imageHeight: processed?.height_px ?? undefined,
    imageFileSize: processed?.file_size_bytes
      ? Number(processed.file_size_bytes)
      : undefined,
    cameraModel: String(row.camera_model),
    opticsModel: String(row.optics_model ?? ""),
    mountTracker: String(row.mount_tracker ?? ""),
    mobileSpecs: (row.mobile_specs as string | null) ?? "",
    shutterExposure: String(row.shutter_exposure),
    processingSoftware: String(row.processing_software ?? ""),
    processingNotes: String(row.processing_notes ?? ""),
    status: row.status as SubmissionStatus,
    votes: voteCount,
    awardLabel: publishedAward?.award_title ?? undefined,
    awardPlacement: publishedAward?.placement ?? undefined,
    createdAt: String(row.created_at ?? ""),
  };
}

export async function fetchPublicGalleryData(): Promise<{
  submissions: GallerySubmission[];
  siteMode: SiteMode | null;
  votingOpen: boolean;
} | null> {
  const adminClient = createAdminSupabaseClient();
  if (!adminClient) return null;

  const [settingsRes, subsRes] = await Promise.all([
    adminClient
      .from("competition_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle(),
    adminClient
      .from("submissions")
      .select(PUBLIC_SUBMISSION_SELECT)
      .in("status", ["APPROVED", "SHORTLISTED"])
      .order("created_at", { ascending: false }),
  ]);

  if (settingsRes.error || subsRes.error) {
    console.error(
      "[publicGallery fetchPublicGalleryData]",
      settingsRes.error?.message || subsRes.error?.message
    );
    return null;
  }

  const rows = (subsRes.data ?? []) as RawPublicRow[];
  const ids = rows.map((r) => String(r.id));

  const voteCounts = new Map<string, number>();
  if (ids.length > 0) {
    const { data: votesData } = await adminClient
      .from("public_votes")
      .select("submission_id")
      .in("submission_id", ids);

    for (const v of votesData ?? []) {
      const subId = String(v.submission_id);
      voteCounts.set(subId, (voteCounts.get(subId) ?? 0) + 1);
    }
  }

  return {
    siteMode: normalizeSiteMode(settingsRes.data?.phase_override ?? null),
    votingOpen: Boolean(
      (settingsRes.data as { voting_open?: boolean } | null)?.voting_open
    ),
    submissions: rows.map((row) =>
      mapPublicRow(row, voteCounts.get(String(row.id)) ?? 0)
    ),
  };
}

export async function fetchPublicGalleryEntryById(
  id: string
): Promise<GallerySubmission | null> {
  if (!isUuid(id)) return null;

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) return null;

  const [subRes, voteRes] = await Promise.all([
    adminClient
      .from("submissions")
      .select(PUBLIC_SUBMISSION_SELECT)
      .eq("id", id)
      .in("status", ["APPROVED", "SHORTLISTED"])
      .maybeSingle(),
    adminClient
      .from("public_votes")
      .select("id", { count: "exact", head: true })
      .eq("submission_id", id),
  ]);

  if (subRes.error || !subRes.data) return null;

  return mapPublicRow(subRes.data as RawPublicRow, voteRes.count ?? 0);
}
