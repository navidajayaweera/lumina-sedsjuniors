"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Heart, Award, ArrowRight, Images } from "lucide-react";
import { OPEN_CATEGORIES } from "@/lib/competition/constants";
import { getCompetitionPhase } from "@/lib/competition/phase";
import { useLumina } from "@/lib/data/store";
import type { GallerySubmission } from "@/lib/data/types";
import {
  DarkroomLightbox,
  getCategoryLabel,
} from "@/components/gallery/DarkroomLightbox";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";

type GalleryMode = "ALL" | "WINNERS";

export default function GalleryPage() {
  const router = useRouter();
  const { submissions, votedIds, toggleVote, dataLoading, phaseOverride, votingOpen } =
    useLumina();
  const [mode, setMode] = useState<GalleryMode>("ALL");
  const [trackFilter, setTrackFilter] = useState<"ALL" | "YOUNG" | "OPEN">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [mobileOnly, setMobileOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const isArchiveMode = useMemo(
    () => getCompetitionPhase(new Date(), phaseOverride).isArchive,
    [phaseOverride]
  );
  const activeMode: GalleryMode = isArchiveMode ? mode : "ALL";

  const votedSet = useMemo(() => new Set(votedIds), [votedIds]);

  const visibleEntries = useMemo(() => {
    return submissions.filter((entry) => {
      if (entry.status !== "APPROVED" && entry.status !== "SHORTLISTED") {
        return false;
      }
      if (activeMode === "WINNERS" && !entry.awardLabel) return false;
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
  }, [submissions, activeMode, trackFilter, categoryFilter, mobileOnly, query]);

  const selected = useMemo<GallerySubmission | null>(() => {
    if (!selectedId) return null;
    return (
      visibleEntries.find((e) => e.id === selectedId) ??
      submissions.find((e) => e.id === selectedId) ??
      null
    );
  }, [selectedId, visibleEntries, submissions]);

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
      <section className="relative -mt-20 overflow-hidden px-4 pb-4 pt-32 sm:-mt-24 sm:px-6 sm:pb-5 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-55"
        />

        <FadeIn
          immediate
          className="relative mx-auto max-w-[860px] text-center"
        >
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Submission <span className="text-[#7E98B8]">Gallery</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#9FB5D1] sm:text-base">
            Explore verified night-sky astrophotography captured across Sri
            Lanka for Lumina &apos;26.
          </p>

          {isArchiveMode && (
            <div className="mt-6 flex justify-center">
              <div className="glass-capsule inline-flex rounded-full p-1">
                {[
                  { id: "ALL" as const, label: "All Approved" },
                  { id: "WINNERS" as const, label: "Winners" },
                ].map((item) => {
                  const active = activeMode === item.id;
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
            </div>
          )}
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Filter & Search Bar */}
        <div className="glass-subtle flex flex-col gap-3 rounded-2xl p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "YOUNG", "OPEN"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTrackFilter(t);
                  if (t === "YOUNG") setCategoryFilter("ALL");
                }}
                className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-medium transition-colors ${
                  trackFilter === t
                    ? "glass-pill-active text-white"
                    : "border border-blue-200/15 bg-[#001845]/55 text-[#9FB5D1] hover:border-blue-300/30 hover:text-white"
                }`}
              >
                {t === "ALL" ? "All Tracks" : t === "YOUNG" ? "Young" : "Open"}
              </button>
            ))}

            {trackFilter !== "YOUNG" && (
              <GlassSelect
                value={categoryFilter}
                onChange={setCategoryFilter}
                ariaLabel="Filter by category"
                variant="pill"
                className="w-full sm:w-44"
                options={[
                  { value: "ALL", label: "All Categories" },
                  ...OPEN_CATEGORIES.map((cat) => ({
                    value: cat.id,
                    label: cat.shortName,
                  })),
                ]}
              />
            )}

            <button
              type="button"
              onClick={() => setMobileOnly((v) => !v)}
              className={`inline-flex h-9 items-center rounded-full px-4 text-xs font-medium transition-colors ${
                mobileOnly
                  ? "glass-pill-active text-white"
                  : "border border-blue-200/15 bg-[#001845]/55 text-[#9FB5D1] hover:border-blue-300/30 hover:text-white"
              }`}
            >
              Mobile Only
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8FA8C8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, camera, location..."
              className="h-9 w-full rounded-full border border-blue-200/15 bg-[#001233] pl-9 pr-4 text-xs text-white placeholder:text-[#8FA8C8] focus:border-blue-300/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Exhibition Grid */}
        {dataLoading ? (
          <div className="glass-subtle mt-5 rounded-3xl p-12 text-center text-sm text-[#9FB5D1]">
            Loading verified submissions...
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="glass mt-5 rounded-3xl p-10 text-center transition-colors duration-300 hover:border-blue-300/25 sm:p-12">
            <Images className="mx-auto h-9 w-9 text-blue-300/80" />
            <h2 className="mt-3.5 text-lg font-semibold text-white">
              {submissions.length === 0
                ? "No Verified Entries Published Yet"
                : "No Entries Match Your Filters"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#9FB5D1]">
              {submissions.length === 0
                ? "Submitted astrophotographs appear in the exhibition gallery once their unedited RAW files are verified by the Organizing Committee."
                : "Try adjusting your division, category, or search filter."}
            </p>
            <div className="mt-5 flex justify-center">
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
          <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
            {visibleEntries.map((entry) => {
              const voted = votedSet.has(entry.id);
              return (
                <FadeIn key={entry.id}>
                  <article className="group overflow-hidden rounded-2xl border border-blue-200/[0.08] bg-[#001233]/70 transition-colors duration-300 hover:border-blue-300/25">
                    <button
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className="block w-full text-left"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#020611]">
                        <img
                          src={entry.imageUrl}
                          alt={entry.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                        />
                        {entry.awardLabel && activeMode === "WINNERS" && (
                          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
                            <Award className="h-3 w-3" />
                            {entry.awardLabel}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2.5 border-t border-blue-200/[0.06] px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <h2 className="truncate text-[13px] font-semibold text-white transition-colors group-hover:text-blue-200">
                          {entry.title}
                        </h2>
                        <p className="mt-0.5 truncate text-[11px] text-[#7E98B8]">
                          {entry.photographerName} · {getCategoryLabel(entry)}
                        </p>
                      </button>

                      {votingOpen && (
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
                      )}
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
        onClose={() => setSelectedId(null)}
        onPrev={
          currentIdx > 0
            ? () => setSelectedId(visibleEntries[currentIdx - 1].id)
            : undefined
        }
        onNext={
          currentIdx >= 0 && currentIdx < visibleEntries.length - 1
            ? () => setSelectedId(visibleEntries[currentIdx + 1].id)
            : undefined
        }
      />
    </div>
  );
}
