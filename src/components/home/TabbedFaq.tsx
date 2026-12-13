"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import {
  ACCORDION_TRANSITION,
  FadeIn,
  INDICATOR_TRANSITION,
  PANEL_TRANSITION,
} from "@/components/motion/MotionPrimitives";

type FaqCategory = "GENERAL" | "SUBMISSIONS" | "TIMELINE";

interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

const TABS: { id: FaqCategory; label: string }[] = [
  { id: "GENERAL", label: "General" },
  { id: "SUBMISSIONS", label: "Submissions" },
  { id: "TIMELINE", label: "Timeline" },
];

const STATIC_FAQS: FaqItem[] = [
  {
    id: "gen-1",
    category: "GENERAL",
    question: "Who can participate in Lumina '26?",
    answer:
      "Lumina '26 is open to all Sri Lankan citizens with an interest in astrophotography, from school students to working professionals. Choose either the Young Competition (aged 18 or below as of December 31, 2026) or the Open Competition (all ages).",
  },
  {
    id: "gen-2",
    category: "GENERAL",
    question: "Can I enter both the Young and Open tracks?",
    answer:
      "No. Each individual may participate in only one track. Participants aged 18 or below may choose to enter the Open Competition instead, provided they do not submit any entries to the Young Competition. Young allows up to 5 photos total; Open allows up to 3 per category across 4 categories (12 max).",
  },
  {
    id: "gen-3",
    category: "GENERAL",
    question: "What are the categories and awards in Lumina '26?",
    answer:
      "The Young Competition is evaluated in a single judging pool awarding Young Astrophotographer of the Year – Sri Lanka 2026 and Best Amateur Astrophotograph (1st Place, 1st & 2nd Runner-Up). The Open Competition features four categories — Deep Sky Imaging, Lunar, Solar & Planetary Imaging, Nightscapes, and People & Space — along with Astrophotographer of the Year and Best Astrophotograph awards.",
  },
  {
    id: "gen-4",
    category: "GENERAL",
    question: "How do I opt into the Special Awards?",
    answer:
      "Select the corresponding checkboxes on the official submission form when uploading your entry to be considered for Most Popular Photograph (public voting on SEDS Juniors social media), Best Mobile Photograph (requires full mobile device specifications), or Best Astroprocessor of the Year (requires a detailed processing workflow breakdown).",
  },
  {
    id: "sub-1",
    category: "SUBMISSIONS",
    question: "What are the file format and size requirements?",
    answer:
      "Final processed images must be submitted as .jpg or .jpeg files in the sRGB color space, with a minimum resolution of Full HD (1920 × 1080) and a maximum file size of 4 MB. Watermarks, borders, and text overlays are not permitted.",
  },
  {
    id: "sub-2",
    category: "SUBMISSIONS",
    question: "How is raw data verified for each submission?",
    answer:
      "Every entry requires a valid Google Drive link set to 'Anyone with the link can view' containing original unedited subframes (Lights and calibration frames) for stacked images, or the unedited RAW / straight-out-of-camera image for single exposures, plus a setup photo or workflow screenshots.",
  },
  {
    id: "sub-3",
    category: "SUBMISSIONS",
    question: "What processing and composite techniques are allowed?",
    answer:
      "Stacking, calibration, and same-location composites (foreground blends, focus blends, tracked-sky/untracked-foreground blends, and astronomical sequences) are permitted. AI generation or AI upscaling, remote observatory data, sky replacements from another location or time, and watermarks or text overlays are strictly prohibited.",
  },
  {
    id: "sub-4",
    category: "SUBMISSIONS",
    question: "Can I edit or replace my entries after submitting?",
    answer:
      "Yes. Competitors may edit, replace, or update their submitted entries at any time until the submission portal closes on December 31, 2026, at 11:59 PM (SLST), after which all submissions become final.",
  },
  {
    id: "time-1",
    category: "TIMELINE",
    question: "When must submitted photographs have been captured?",
    answer:
      "All submitted photographs must be captured within the official 2026 capture window: between January 1, 2026, and December 31, 2026. Images captured outside this period are not eligible.",
  },
  {
    id: "time-2",
    category: "TIMELINE",
    question: "When does the submission portal open and close?",
    answer:
      "The official submission portal opens on December 14, 2026, and closes on December 31, 2026, at 11:59 PM (SLST). Late submissions will not be accepted.",
  },
  {
    id: "time-3",
    category: "TIMELINE",
    question: "When is the educational webinar series held?",
    answer:
      "The virtual Zoom webinar series runs from December 1 to December 20, 2026, covering three modules: Foundations of Astrophotography, Deep-Sky & Solar System Imaging, and Post-Processing & Data Reduction.",
  },
  {
    id: "time-4",
    category: "TIMELINE",
    question: "When do public voting, judging, and results release take place?",
    answer:
      "Submission review and raw data verification take place during the 1st week of January 2027, Most Popular public voting runs from January 4 to 8, 2027, independent judging takes place across the 1st and 2nd weeks of January 2027, and official results are released in the 3rd week of January 2027.",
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
                      transition={INDICATOR_TRANSITION}
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-x-2 bottom-0 h-9 rounded-full"
                      style={{
                        background:
                          "radial-gradient(ellipse 65% 80% at 50% 100%, rgba(4, 102, 200, 0.52) 0%, transparent 75%)",
                      }}
                    />
                    <motion.span
                      layoutId="faq-tab-line"
                      transition={INDICATOR_TRANSITION}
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

      {/* Accordion Rows */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={PANEL_TRANSITION}
          className="divide-y divide-blue-200/10"
        >
          {items.map((item) => {
            const isOpen = openId === item.id;

            return (
              <div key={item.id} className="py-5 sm:py-6">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-start justify-between gap-4 text-left"
                >
                  <span
                    className={`flex-1 text-sm font-medium transition-colors sm:text-base ${
                      isOpen
                        ? "text-white"
                        : "text-slate-200 group-hover:text-blue-200"
                    }`}
                  >
                    {item.question}
                  </span>

                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={PANEL_TRANSITION}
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
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={ACCORDION_TRANSITION}
                      className="overflow-hidden"
                    >
                      <p className="max-w-3xl pt-3.5 text-sm leading-relaxed text-[#9FB5D1]">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
