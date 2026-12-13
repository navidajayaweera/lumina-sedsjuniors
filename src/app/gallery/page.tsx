"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Heart, Award, ArrowRight, Images } from "lucide-react";
import { OPEN_CATEGORIES } from "@/lib/competition/constants";
import { useLumina } from "@/lib/data/store";
import type { GallerySubmission } from "@/lib/data/types";
import {
  DarkroomLightbox,
  getCategoryLabel,
} from "@/components/gallery/DarkroomLightbox";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";

type GalleryMode = "ALL" | "SHORTLISTED" | "WINNERS";

export default function GalleryPage() {
  const router = useRouter();
  const { submissions, votedIds, toggleVote, dataLoading } = useLumina();
  const [mode, setMode] = useState<GalleryMode>("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | "YOUNG" | "OPEN">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [mobileOnly, setMobileOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<GallerySubmission | null>(null);

  const visibleEntries = useMemo(() => {
    return submissions.filter((entry) => {
      if (entry.status !== "APPROVED" && entry.status !== "SHORTLISTED") {
        return false;
      }
      if (mode === "SHORTLISTED" && entry.status !== "SHORTLISTED") return false;
      if (mode === "WINNERS" && !entry.awardLabel) return false;
      if (trackFilter !== "ALL" && entry.track !== trackFilter) return false;
      if (categoryFilter !== "ALL" && entry.category !== categoryFilter) {
        return false;
      }
      if (mobileOnly && !entry.isMobileCapture) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay =
          `${entry.title} ${entry.photographerName} ${entry.captureLocation} ${entry.cameraModel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, mode, trackFilter, categoryFilter, mobileOnly, query]);

  const currentIdx = selected
    ? visibleEntries.findIndex((e) => e.id === selected.id)
    : -1;

  const handleVote = async (id: string) => {
    const res = await toggleVote(id);
    if (res.requiresAuth) {
      router.push("/login?next=/gallery");
    }
  };

  return (
    <div className="pb-12">
      {/* Subtle Top Cobalt Page Wash */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
        />

        <FadeIn immediate className="relative mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-6 text-center lg:flex-row lg:text-left">
          <div>
            <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Submission <span className="text-[#7E98B8]">Gallery</span>
            </h1>
            <p className="mt-2 text-sm text-[#9FB5D1]">
              Verified Sri Lankan astrophotographs with uncropped darkroom
              inspection &amp; EXIF telemetry.
            </p>
          </div>

          <div className="glass-capsule inline-flex rounded-full p-1">
            {[
              { id: "ALL" as const, label: "All Approved" },
              { id: "SHORTLISTED" as const, label: "Shortlisted" },
              { id: "WINNERS" as const, label: "Winners" },
            ].map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                    active ? "text-white" : "text-[#7E98B8] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="gallery-mode-pill"
                      transition={{ duration: 0.3, ease: FLUID_EASE }}
                      className="glass-pill-active absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Compact Filter Strip */}
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-200/15 bg-[#001233]/85 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "YOUNG", "OPEN"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTrackFilter(t);
                  if (t === "YOUNG") setCategoryFilter("ALL");
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  trackFilter === t
                    ? "glass-pill-active text-white"
                    : "border border-blue-200/15 bg-[#001845]/55 text-[#9FB5D1] hover:text-white"
                }`}
              >
                {t === "ALL" ? "All Tracks" : t === "YOUNG" ? "Young" : "Open"}
              </button>
            ))}

            {trackFilter !== "YOUNG" && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-full border border-blue-200/15 bg-[#001845] px-4 py-1.5 text-xs text-slate-200 focus:border-blue-300/50 focus:outline-none"
              >
                <option value="ALL" className="bg-[#001845]">
                  All Categories
                </option>
                {OPEN_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-[#001845]">
                    {cat.shortName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setMobileOnly((v) => !v)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                mobileOnly
                  ? "glass-pill-active text-white"
                  : "border border-blue-200/15 bg-[#001845]/55 text-[#9FB5D1] hover:text-white"
              }`}
            >
              Mobile Only
            </button>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8FA8C8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, camera, location..."
              className="w-full rounded-full border border-blue-200/15 bg-[#001233] py-2 pl-9 pr-4 text-xs text-white placeholder:text-[#8FA8C8] focus:border-blue-300/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Exhibition Grid */}
        {dataLoading ? (
          <div className="glass-subtle mt-10 rounded-3xl p-16 text-center text-sm text-[#9FB5D1]">
            Loading verified submissions...
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="glass mt-10 rounded-3xl p-14 text-center transition-colors duration-300 hover:border-blue-300/25">
            <Images className="mx-auto h-9 w-9 text-blue-300/80" />
            <h2 className="mt-4 text-lg font-semibold text-white">
              {submissions.length === 0
                ? "No Verified Entries Published Yet"
                : "No Entries Match Your Filters"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#9FB5D1]">
              {submissions.length === 0
                ? "Submitted astrophotographs appear in the exhibition gallery once their unedited RAW files are verified by the Organizing Committee."
                : "Try adjusting your division, category, or search filter."}
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/submit"
                className="cta-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold"
              >
                Submit Your Photograph
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEntries.map((entry) => {
              const voted = votedIds.includes(entry.id);
              return (
                <FadeIn key={entry.id}>
                  <article className="glass-subtle group rounded-3xl p-2.5 transition-colors duration-300 hover:border-blue-300/25">
                    <button
                      type="button"
                      onClick={() => setSelected(entry)}
                      className="block w-full text-left"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#020611]">
                        <img
                          src={entry.imageUrl}
                          alt={entry.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.015]"
                        />
                        {entry.awardLabel && mode === "WINNERS" && (
                          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
                            <Award className="h-3 w-3" />
                            {entry.awardLabel}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-3 px-3 pb-2.5 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelected(entry)}
                        className="min-w-0 text-left"
                      >
                        <h2 className="truncate text-sm font-semibold text-white group-hover:text-blue-200">
                          {entry.title}
                        </h2>
                        <p className="mt-0.5 truncate text-xs text-[#7E98B8]">
                          {entry.photographerName} · {getCategoryLabel(entry)}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleVote(entry.id)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                          voted
                            ? "border-blue-300/45 bg-blue-500/20 text-blue-200"
                            : "border-blue-200/15 bg-[#001845]/55 text-[#9FB5D1] hover:text-white"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            voted ? "fill-blue-300 text-blue-300" : ""
                          }`}
                        />
                        <span className="font-mono text-[11px] tabular-nums">
                          {entry.votes}
                        </span>
                      </button>
                    </div>
                  </article>
                </FadeIn>
              );
            })}
          </div>
        )}
      </div>

      <DarkroomLightbox
        entry={selected}
        onClose={() => setSelected(null)}
        onPrev={
          currentIdx > 0
            ? () => setSelected(visibleEntries[currentIdx - 1])
            : undefined
        }
        onNext={
          currentIdx >= 0 && currentIdx < visibleEntries.length - 1
            ? () => setSelected(visibleEntries[currentIdx + 1])
            : undefined
        }
      />
    </div>
  );
}
