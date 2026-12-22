"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Heart,
  Share2,
  Check,
} from "lucide-react";
import type { GallerySubmission } from "@/lib/data/types";
import { OPEN_CATEGORIES } from "@/lib/competition/constants";
import { useLumina } from "@/lib/data/store";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";

interface DarkroomLightboxProps {
  entry: GallerySubmission | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export function getCategoryLabel(entry: GallerySubmission): string {
  if (entry.track === "YOUNG") return "Young";
  const found = OPEN_CATEGORIES.find((c) => c.id === entry.category);
  return found ? found.shortName : entry.subjectTag;
}

export function DarkroomLightbox({
  entry,
  onClose,
  onPrev,
  onNext,
}: DarkroomLightboxProps) {
  const router = useRouter();
  const { votedIds, toggleVote, votingOpen } = useLumina();
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setZoomed(false);
  }, [entry?.id]);

  useEffect(() => {
    if (!entry) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [entry, onClose, onPrev, onNext]);

  const handleShare = async () => {
    if (!entry) return;
    const url = `${window.location.origin}/gallery/${entry.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleVote = async () => {
    if (!entry) return;
    const res = await toggleVote(entry.id);
    if (res.requiresAuth) {
      onClose();
      router.push(`/login?next=${encodeURIComponent(`/gallery/${entry.id}`)}`);
    }
  };

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          role="dialog"
          aria-modal="true"
          aria-label={entry.title}
          className="fixed inset-0 z-50 flex flex-col bg-[#020611]/96 backdrop-blur-2xl lg:flex-row lg:gap-4 lg:p-4"
        >
          {/* Pure Zero-Tint Darkroom Canvas */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#020611] p-4 sm:p-8 lg:rounded-3xl lg:border lg:border-blue-200/10">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
              className="glass-capsule absolute left-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full text-slate-200 hover:text-white"
            >
              {zoomed ? (
                <ZoomOut className="h-4 w-4" />
              ) : (
                <ZoomIn className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close darkroom view"
              className="glass-capsule absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full text-slate-200 hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>

            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous photograph"
                className="glass-capsule absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-slate-200 hover:text-white sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {onNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label="Next photograph"
                className="glass-capsule absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-slate-200 hover:text-white sm:flex"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}

            <motion.img
              key={entry.id}
              src={entry.imageUrl}
              alt={entry.title}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: zoomed ? 1.35 : 1 }}
              transition={{ duration: 0.34, ease: FLUID_EASE }}
              onClick={() => setZoomed((z) => !z)}
              className={`max-h-[72vh] max-w-full rounded-2xl object-contain lg:max-h-[86vh] ${
                zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
              }`}
            />
          </div>

          {/* Rounded Midnight-Navy Telemetry Sidebar */}
          <aside className="glass flex w-full shrink-0 flex-col justify-between overflow-y-auto p-6 sm:p-7 lg:w-[380px] lg:rounded-3xl">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] tabular-nums text-blue-300">
                    {entry.entryCode}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-white">
                    {entry.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    {entry.photographerName} · {getCategoryLabel(entry)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close darkroom view"
                  className="glass-subtle hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-300 hover:text-white lg:flex"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-blue-200/10 pt-5 text-xs">
                <div>
                  <dt className="text-[#8FA8C8]">Location</dt>
                  <dd className="mt-0.5 text-slate-200">
                    {entry.captureLocation}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8FA8C8]">Date</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-200">
                    {entry.captureDatesExtra || entry.captureDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8FA8C8]">Camera / Mobile</dt>
                  <dd className="mt-0.5 font-mono text-slate-200">
                    {entry.cameraModel}
                  </dd>
                </div>
                {entry.opticsModel && (
                  <div>
                    <dt className="text-[#8FA8C8]">Other Equipment</dt>
                    <dd className="mt-0.5 font-mono text-slate-200">
                      {entry.opticsModel}
                    </dd>
                  </div>
                )}
                <div className="col-span-2">
                  <dt className="text-[#8FA8C8]">Acquisition Settings</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap font-mono tabular-nums text-slate-200">
                    {entry.shutterExposure}
                  </dd>
                </div>
                {entry.mountTracker && (
                  <div className="col-span-2">
                    <dt className="text-[#8FA8C8]">Special Methods / Mount</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap text-slate-300">
                      {entry.mountTracker}
                    </dd>
                  </div>
                )}
                {entry.skyConditions && (
                  <div className="col-span-2">
                    <dt className="text-[#8FA8C8]">Sky Conditions</dt>
                    <dd className="mt-0.5 text-slate-300">
                      {entry.skyConditions}
                    </dd>
                  </div>
                )}
                {entry.processingSoftware && (
                  <div className="col-span-2">
                    <dt className="text-[#8FA8C8]">Software</dt>
                    <dd className="mt-0.5 text-slate-300">
                      {entry.processingSoftware}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="mt-6 flex items-center gap-2.5 border-t border-blue-200/10 pt-5">
              {votingOpen && (
                <button
                  type="button"
                  onClick={() => void handleVote()}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
                    votedIds.includes(entry.id)
                      ? "border-blue-300/50 bg-[#0466C8]/30 text-blue-100"
                      : "glass-interactive text-slate-200"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      votedIds.includes(entry.id)
                        ? "fill-blue-300 text-blue-300"
                        : ""
                    }`}
                  />
                  <span>Vote</span>
                  <span className="font-mono tabular-nums text-[#9FB5D1]">
                    {entry.votes}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShare}
                className={`glass-interactive inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-slate-200 ${
                  votingOpen ? "" : "flex-1 justify-center"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </>
                )}
              </button>
            </div>
          </aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
