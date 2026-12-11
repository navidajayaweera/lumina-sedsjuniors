"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";

type FaqCategory = "GENERAL" | "RULES" | "SUBMISSIONS";

interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  tags: string[];
}

const TABS: { id: FaqCategory; label: string }[] = [
  { id: "GENERAL", label: "General" },
  { id: "RULES", label: "Rules & RAW" },
  { id: "SUBMISSIONS", label: "Submissions" },
];

const STATIC_FAQS: FaqItem[] = [
  {
    id: "gen-1",
    category: "GENERAL",
    question: "Who can participate in Lumina '26?",
    answer:
      "Lumina '26 is open to all Sri Lankan citizens with an interest in astrophotography, from school students to working professionals. Choose either the Young Competition (aged 18 or below as of December 31, 2026) or the Open Competition (all ages).",
    tags: ["Sri Lankan Citizens", "Young (≤18)", "Open Track"],
  },
  {
    id: "gen-2",
    category: "GENERAL",
    question: "Can I enter both the Young and Open tracks?",
    answer:
      "No. Each individual may participate in only one track. Participants aged 18 or below may choose to enter the Open Competition instead, provided they do not submit any entries to the Young Competition. Young allows up to 5 photos total; Open allows up to 3 per category across 4 categories (12 max).",
    tags: ["One Track Only", "Max 5 Young", "Max 12 Open"],
  },
  {
    id: "rul-1",
    category: "RULES",
    question: "How is raw data verified for each submission?",
    answer:
      "Every entry requires a valid Google Drive link set to 'Anyone with the link can view' containing original unedited subframes (Lights and calibration frames) for stacked images, or the unedited RAW / straight-out-of-camera image for single exposures, plus a setup photo or workflow screenshots.",
    tags: ["Google Drive Proof", "Unedited RAW / Subframes", "Setup or Workflow"],
  },
  {
    id: "rul-2",
    category: "RULES",
    question: "What processing and composite techniques are allowed?",
    answer:
      "Stacking, calibration, and same-location composites (foreground blends, focus blends, tracked-sky/untracked-foreground blends, and astronomical sequences) are permitted. AI generation or AI upscaling, remote observatory data, sky replacements from another location or time, and watermarks or text overlays are strictly prohibited.",
    tags: ["Same-Location Composites", "Zero AI", "Original Data Only"],
  },
  {
    id: "sub-1",
    category: "SUBMISSIONS",
    question: "What are the capture dates, portal dates, and file requirements?",
    answer:
      "Photographs must be captured between January 1 and December 31, 2026. The portal is open from December 14 to December 31, 2026 at 11:59 PM (SLST). Final images must be .jpg or .jpeg in sRGB, at least Full HD (1920 × 1080), and under 4 MB.",
    tags: ["Jan 1 – Dec 31, 2026", "Portal Dec 14–31", "sRGB JPG ≤ 4 MB"],
  },
  {
    id: "sub-2",
    category: "SUBMISSIONS",
    question: "How do I opt into the Special Awards?",
    answer:
      "Select the corresponding checkboxes on the official submission form when uploading your entry to be considered for Most Popular Photograph (public voting January 4–8, 2027), Best Mobile Photograph (requires full mobile device specifications), or Best Astroprocessor of the Year (requires a detailed workflow breakdown).",
    tags: ["Most Popular", "Best Mobile", "Best Astroprocessor"],
  },
];

export function TabbedFaq() {
  const [activeTab, setActiveTab] = useState<FaqCategory>("GENERAL");
  const [openId, setOpenId] = useState<string | null>("gen-1");

  const items = useMemo<FaqItem[]>(() => {
    return STATIC_FAQS.filter((item) => item.category === activeTab);
  }, [activeTab]);

  const handleTabChange = (tab: FaqCategory) => {
    setActiveTab(tab);
    const nextFirst = STATIC_FAQS.find((f) => f.category === tab)?.id ?? null;
    setOpenId(nextFirst);
  };

  return (
    <section className="mx-auto max-w-[1060px] px-4 py-20 sm:px-6">
      <FadeIn className="flex flex-col justify-between gap-6 border-b border-blue-200/15 pb-7 md:flex-row md:items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
            Got Questions?
            <span className="block text-[#7E98B8]">We&apos;ve Got Answers</span>
          </h2>
        </div>

        {/* Glowing Cobalt Category Tabs */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`relative px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active ? "text-white" : "text-[#7E98B8] hover:text-blue-100"
                }`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="faq-tab-glow"
                      transition={{ duration: 0.3, ease: FLUID_EASE }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-full blur-md"
                      style={{
                        background:
                          "radial-gradient(ellipse at 50% 100%, rgba(4, 102, 200, 0.65) 0%, transparent 75%)",
                      }}
                    />
                    <motion.span
                      layoutId="faq-tab-line"
                      transition={{ duration: 0.3, ease: FLUID_EASE }}
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#0466C8] via-blue-100 to-[#0466C8]"
                    />
                  </>
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </FadeIn>

      {/* Numbered Monospace Rows (001) - (00N) */}
      <div className="divide-y divide-blue-200/10">
        {items.map((item, idx) => {
          const isOpen = openId === item.id;
          const num = `(${String(idx + 1).padStart(3, "0")})`;

          return (
            <div key={item.id} className="py-5 sm:py-6">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                aria-expanded={isOpen}
                className="group flex w-full items-start justify-between gap-4 text-left"
              >
                <div className="grid flex-1 gap-2 sm:grid-cols-12 sm:items-center sm:gap-6">
                  <span className="font-mono text-xs tabular-nums text-[#8FA8C8] sm:col-span-2">
                    {num}
                  </span>
                  <span
                    className={`text-sm font-medium transition-colors sm:col-span-10 sm:text-base ${
                      isOpen
                        ? "text-white"
                        : "text-slate-200 group-hover:text-blue-200"
                    }`}
                  >
                    {item.question}
                  </span>
                </div>

                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isOpen
                      ? "border-blue-300/50 bg-[#0466C8]/25 text-blue-100"
                      : "border-blue-200/15 bg-[#001845]/70 text-[#7E98B8] group-hover:text-white"
                  }`}
                >
                  {isOpen ? (
                    <Minus className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: FLUID_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="grid pt-4 sm:grid-cols-12 sm:gap-6">
                      <div className="hidden sm:col-span-2 sm:block" />
                      <div className="sm:col-span-10">
                        <p className="max-w-2xl text-sm leading-relaxed text-[#9FB5D1]">
                          {item.answer}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-blue-200/15 bg-[#001845]/80 px-2.5 py-1 font-mono text-[11px] text-blue-200/90"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
