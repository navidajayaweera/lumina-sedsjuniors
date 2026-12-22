import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OPEN_CATEGORIES } from "@/lib/competition/constants";
import { fetchPublicGalleryEntryById } from "@/lib/data/publicGallery";

const fetchPublicEntry = cache(async (id: string) =>
  fetchPublicGalleryEntryById(id)
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const entry = await fetchPublicEntry(id);
  if (!entry) return { title: "Entry Not Found" };

  return {
    title: `${entry.title} by ${entry.photographerName}`,
    description: `${entry.description ?? ""} — Captured at ${entry.captureLocation} (${entry.cameraModel})`,
    openGraph: {
      title: `${entry.title} — Lumina '26`,
      description: entry.description ?? "",
      images: entry.imageUrl ? [entry.imageUrl] : [],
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

  const categoryName =
    entry.track === "YOUNG"
      ? "Young"
      : OPEN_CATEGORIES.find((c) => c.id === entry.category)?.name ??
        entry.subjectTag ??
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
            src={entry.imageUrl}
            alt={entry.title}
            className="max-h-[78vh] w-auto rounded-2xl object-contain"
          />
        </div>

        <aside className="glass rounded-3xl p-7 lg:col-span-4">
          <p className="font-mono text-xs tabular-nums text-blue-300">
            {entry.entryCode}
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            {entry.title}
          </h1>
          <p className="mt-2 text-sm text-slate-200">
            {entry.photographerName}
          </p>
          <p className="text-xs text-[#7E98B8]">
            {entry.affiliation
              ? `${entry.affiliation} · ${categoryName}`
              : categoryName}
          </p>

          {entry.description && (
            <p className="mt-5 text-sm leading-relaxed text-[#9FB5D1]">
              {entry.description}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-blue-200/15 pt-6 text-xs">
            <div>
              <dt className="text-[#8FA8C8]">Location</dt>
              <dd className="mt-1 text-slate-200">{entry.captureLocation}</dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">Date</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-200">
                {entry.captureDatesExtra || entry.captureDate}
              </dd>
            </div>
            <div>
              <dt className="text-[#8FA8C8]">Camera / Mobile</dt>
              <dd className="mt-1 font-mono text-slate-200">
                {entry.cameraModel}
              </dd>
            </div>
            {entry.opticsModel && (
              <div>
                <dt className="text-[#8FA8C8]">Other Equipment</dt>
                <dd className="mt-1 font-mono text-slate-200">
                  {entry.opticsModel}
                </dd>
              </div>
            )}
            <div className="col-span-2">
              <dt className="text-[#8FA8C8]">Acquisition Settings</dt>
              <dd className="mt-1 whitespace-pre-wrap font-mono tabular-nums text-slate-200">
                {entry.shutterExposure}
              </dd>
            </div>
            {entry.mountTracker && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Special Methods / Mount</dt>
                <dd className="mt-1 whitespace-pre-wrap text-slate-300">
                  {entry.mountTracker}
                </dd>
              </div>
            )}
            {entry.skyConditions && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Sky Conditions</dt>
                <dd className="mt-1 text-slate-300">{entry.skyConditions}</dd>
              </div>
            )}
            {entry.processingSoftware && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Software</dt>
                <dd className="mt-1 text-slate-300">
                  {entry.processingSoftware}
                </dd>
              </div>
            )}
            {entry.processingNotes && (
              <div className="col-span-2">
                <dt className="text-[#8FA8C8]">Processing Workflow</dt>
                <dd className="mt-1 leading-relaxed text-[#9FB5D1]">
                  {entry.processingNotes}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
