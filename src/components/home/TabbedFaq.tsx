"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { FadeIn, FLUID_EASE } from "@/components/motion/MotionPrimitives";
import type { AnnouncementItem } from "@/lib/data/types";

type FaqCategory = "GENERAL" | "RULES" | "SUBMISSIONS" | "UPDATES";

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
  { id: "UPDATES", label: "Live Updates" },
];

const STATIC_FAQS: FaqItem[] = [
  {
    id: "gen-1",
    category: "GENERAL",
    question: "Who can participate in Lumina '26?",
    answer:
      "Lumina '26 is open to all school students and amateur/independent astrophotographers across Sri Lanka. Choose either the Young Competition (age 18 & below on Dec 28, 2026) or the Open Competition (all ages).",
    tags: ["Sri Lanka Wide", "Young (≤18)", "Open Division"],
  },
  {
    id: "gen-2",
    category: "GENERAL",
    question: "Can I enter both Young and Open divisions?",
    answer:
      "No. To ensure fairness across age groups, each competitor may participate in one division only. Young participants may submit up to 5 entries; Open participants may submit up to 3 entries per category (12 total).",
    tags: ["Single-Division Lock", "Max 5 Young", "Max 12 Open"],
  },
  {
    id: "gen-3",
    category: "GENERAL",
    question: "Are the educational webinars free to attend?",
    answer:
      "Yes. All three technical Zoom modules (Dec 1 – Dec 20, 2026) covering Foundations, Deep-Sky/Planetary Imaging, and Post-Processing are free for Sri Lankan participants and school astronomy clubs.",
    tags: ["Zoom Sessions", "Dec 1 – 20", "Free Access"],
  },
  {
    id: "rul-1",
    category: "RULES",
    question: "Do I need to upload an unedited RAW file?",
    answer:
      "Yes. Every entry requires both a final processed JPEG/PNG (max 25 MB) and the untouched camera RAW (.CR2, .CR3, .NEF, .ARW, .DNG, .TIFF) or original smartphone source file (max 50 MB) for private authenticity verification.",
    tags: ["Mandatory RAW", "EXIF Verified", "Private Audit"],
  },
  {
    id: "rul-2",
    category: "RULES",
    question: "What post-processing techniques are allowed vs. prohibited?",
    answer:
      "Calibration frames (darks, flats, bias), stacking, noise reduction, background flattening, and natural color stretching are allowed. AI generative fill, pasted celestial objects, and remote commercial observatory data are strictly prohibited.",
    tags: ["Stacking Allowed", "Zero AI Fill", "Original Data Only"],
  },
  {
    id: "sub-1",
    category: "SUBMISSIONS",
    question: "What is the valid image capture window?",
    answer:
      "All submitted photographs must have been captured entirely by you between January 1, 2026 and December 28, 2026 (submission closing date).",
    tags: ["Jan 1 – Dec 28, 2026", "EXIF Date Check"],
  },
  {
    id: "sub-2",
    category: "SUBMISSIONS",
    question: "How does mobile astrophotography qualify for awards?",
    answer:
      "Simply toggle 'Captured exclusively on smartphone hardware' during Step 2 of submission. Eligible Open Competition entries automatically compete for the Best Mobile Photograph special award.",
    tags: ["Smartphone Hardware", "Best Mobile Award"],
  },
];

export function TabbedFaq({
  announcements,
}: {
  announcements: AnnouncementItem[];
}) {
  const [activeTab, setActiveTab] = useState<FaqCategory>("GENERAL");
  const [openId, setOpenId] = useState<string | null>("gen-1");

  const items = useMemo<FaqItem[]>(() => {
    if (activeTab === "UPDATES") {
      return announcements.map((a) => ({
        id: a.id,
        category: "UPDATES",
        question: a.title,
        answer: a.body,
        tags: [a.tag, a.publishedAt],
      }));
    }
    return STATIC_FAQS.filter((item) => item.category === activeTab);
  }, [activeTab, announcements]);

  const handleTabChange = (tab: FaqCategory) => {
    setActiveTab(tab);
    const nextFirst =
      tab === "UPDATES"
        ? announcements[0]?.id ?? null
        : STATIC_FAQS.find((f) => f.category === tab)?.id ?? null;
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
        {items.length === 0 && (
          <div className="py-10 text-center text-sm text-[#7E98B8]">
            No official announcements published yet.
          </div>
        )}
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
