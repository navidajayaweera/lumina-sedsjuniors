import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OPEN_CATEGORIES } from "@/lib/competition/constants";

function resolveImageUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return baseUrl
    ? `${baseUrl}/storage/v1/object/public/submissions-public/${path}`
    : "";
}

async function fetchPublicEntry(id: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("public_gallery_entries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const entry = await fetchPublicEntry(id);
  if (!entry) return { title: "Entry Not Found" };

  const imageUrl = resolveImageUrl(entry.processed_image_path);

  return {
    title: `${entry.title} by ${entry.photographer_name}`,
    description: `${entry.description ?? ""} — Captured at ${entry.capture_location} (${entry.camera_model})`,
    openGraph: {
      title: `${entry.title} — Lumina '26`,
      description: entry.description ?? "",
      images: imageUrl ? [imageUrl] : [],
    },
  };
}

export default async function GalleryEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const entry = await fetchPublicEntry(id);

  if (!entry) {
    notFound();
  }

  const imageUrl = resolveImageUrl(entry.processed_image_path);
  const categoryName =
    entry.track === "YOUNG"
      ? `Young · ${entry.subject_tag || "General"}`
      : OPEN_CATEGORIES.find((c) => c.id === entry.category)?.name ??
        entry.subject_tag ??
        "Open";

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
      <Link
        href="/gallery"
        className="inline-flex items-center gap-2 text-xs font-medium text-[#9FB5D1] transition-colors hover:text-blue-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Exhibition Gallery
      </Link>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Pure Obsidian Darkroom Frame — Zero Color Tint */}
        <div className="flex items-center justify-center rounded-3xl border border-blue-200/15 bg-[#020611] p-4 lg:col-span-8">
          <img
            src={imageUrl}
            alt={entry.title}
            className="max-h-[78vh] w-auto rounded-2xl object-contain"
          />
        </div>

        <aside className="card-spotlight-hover rounded-3xl p-7 lg:col-span-4">
          <p className="font-mono text-xs tabular-nums text-blue-300">
            {entry.entry_code}
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            {entry.title}
          </h1>
          <p className="mt-2 text-sm text-slate-200">
            {entry.photographer_name}
          </p>
          <p className="text-xs text-[#7E98B8]">
            {entry.photographer_affiliation} · {categoryName}
          </p>

          {entry.description && (
            <p className="mt-5 text-sm leading-relaxed text-[#9FB5D1]">
              {entry.description}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-blue-200/15 pt-6 text-xs">
            <div>
              <dt className="text-[#8FA8C8]">Location</dt>
              <dd className="mt-1 text-slate-200">{entry.capture_location}</dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">Date</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-200">
                {entry.capture_date}
              </dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">Camera</dt>
              <dd className="mt-1 font-mono text-slate-200">
                {entry.camera_model}
              </dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">Optics</dt>
              <dd className="mt-1 font-mono text-slate-200">
                {entry.optics_model}
                {entry.focal_length_mm ? ` (${entry.focal_length_mm})` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">Exposure / Integration</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-200">
                {entry.total_integration_time || entry.shutter_exposure}
              </dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">ISO / Aperture</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-200">
                {entry.iso} · {entry.aperture_f}
              </dd>
            </div>
            {entry.sky_conditions && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Sky Conditions</dt>
                <dd className="mt-1 text-slate-300">{entry.sky_conditions}</dd>
              </div>
            )}
            {entry.is_stacked && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Stacking Subframes</dt>
                <dd className="mt-1 font-mono text-[11px] text-blue-200">
                  Lights: {entry.lights_count || "0"} · Darks:{" "}
                  {entry.darks_count || "0"} · Biases:{" "}
                  {entry.biases_count || "0"} · Flats:{" "}
                  {entry.flats_count || "0"}
                  {entry.dark_flats_count
                    ? ` · Dark Flats: ${entry.dark_flats_count}`
                    : ""}
                </dd>
              </div>
            )}
            <div className="col-span-2">
              <dt className="text-[#8FA8C8]">Software</dt>
              <dd className="mt-1 text-slate-300">
                {entry.processing_software}
              </dd>
            </div>
            {entry.processing_notes && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Processing Workflow</dt>
                <dd className="mt-1 leading-relaxed text-[#9FB5D1]">
                  {entry.processing_notes}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
