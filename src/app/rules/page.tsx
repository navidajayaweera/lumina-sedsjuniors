"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronDown,
  Download,
  Scale,
  Shield,
  Sliders,
  Sparkles,
} from "lucide-react";
import {
  ACCORDION_TRANSITION,
  FadeIn,
  INDICATOR_TRANSITION,
  PANEL_TRANSITION,
} from "@/components/motion/MotionPrimitives";

type TrackTab = "YOUNG" | "OPEN";
type SectionId =
  | "overview"
  | "tracks"
  | "special-awards"
  | "guidelines"
  | "technical-specs"
  | "judging-criteria";

const TRACK_PILLS: { id: TrackTab; label: string }[] = [
  { id: "YOUNG", label: "Young Competition (Under 18)" },
  { id: "OPEN", label: "Open Competition" },
];

function CodeTag({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md border border-blue-200/20 bg-[#001845]/90 px-1.5 py-0.5 font-mono text-[0.85em] text-blue-200">
      {children}
    </code>
  );
}

function RuleBullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-300 shadow-[0_0_8px_rgba(147,197,253,0.75)]"
      />
      <span>{children}</span>
    </li>
  );
}

function DropdownSection({
  id,
  icon: Icon,
  title,
  subtitle,
  isOpen,
  onToggle,
  children,
}: {
  id: SectionId;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-28 overflow-hidden rounded-3xl transition-colors duration-300 ${isOpen
        ? "glass border-blue-300/30"
        : "glass-subtle hover:border-blue-300/25"
        }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`${id}-content`}
        className="group flex w-full items-center justify-between gap-4 px-6 py-5 text-left sm:px-8 sm:py-6"
      >
        <div className="flex items-center gap-3.5">
          <div className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-blue-200 transition-colors duration-300 group-hover:border-blue-200/35 group-hover:text-white">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-white sm:text-xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#8FA8C8]">{subtitle}</p>
            )}
          </div>
        </div>

        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={PANEL_TRANSITION}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200/15 bg-[#001845]/70 text-blue-200 transition-colors group-hover:border-blue-200/30 group-hover:text-white"
        >
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={`${id}-content`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={ACCORDION_TRANSITION}
            className="overflow-hidden"
          >
            <div className="border-t border-blue-200/10 px-6 pb-7 pt-5 sm:px-8 sm:pb-8 sm:pt-6">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default function RulesPage() {
  const [openSections, setOpenSections] = useState<Record<SectionId, boolean>>({
    overview: true,
    tracks: false,
    "special-awards": false,
    guidelines: false,
    "technical-specs": false,
    "judging-criteria": false,
  });
  const [activeTrack, setActiveTrack] = useState<TrackTab>("YOUNG");

  useEffect(() => {
    const syncFromUrl = () => {
      const hash = window.location.hash.replace("#", "") as SectionId | "";
      const params = new URLSearchParams(window.location.search);
      const trackParam = params.get("track")?.toLowerCase();

      if (trackParam === "open") {
        setActiveTrack("OPEN");
      } else if (trackParam === "young") {
        setActiveTrack("YOUNG");
      }

      const validSections: SectionId[] = [
        "overview",
        "tracks",
        "special-awards",
        "guidelines",
        "technical-specs",
        "judging-criteria",
      ];

      const targetSection =
        hash && validSections.includes(hash)
          ? hash
          : trackParam === "open" || trackParam === "young"
            ? "tracks"
            : null;

      if (targetSection) {
        setOpenSections((prev) => ({ ...prev, [targetSection]: true }));
        window.setTimeout(() => {
          document
            .getElementById(targetSection)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    };

    syncFromUrl();
    window.addEventListener("hashchange", syncFromUrl);
    return () => window.removeEventListener("hashchange", syncFromUrl);
  }, []);

  const toggleSection = (id: SectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="pb-16">
      {/* Page Hero Wash */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-60"
        />
        <FadeIn immediate className="relative mx-auto max-w-[860px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Rules &amp;{" "}
            <span className="text-[#7E98B8]">Regulations</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#9FB5D1] sm:text-base">
            Official competition rules, track eligibility, technical submission
            requirements, and judging criteria for Lumina &apos;26.
          </p>
          <div className="mt-6 flex flex-col items-center gap-2.5">
            <a
              href="/Lumina-26-Official-Rules-and-Regulations.pdf"
              download="Lumina-26-Official-Rules-and-Regulations.pdf"
              className="cta-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold"
            >
              <Download className="h-4 w-4" />
              Download Official Rules (PDF)
            </a>
            <p className="text-xs text-[#7E98B8]">
              Always refer to the website, as it contains the most up-to-date
              Rules &amp; Regulations.
            </p>
          </div>
        </FadeIn>
      </section>

      <div className="mx-auto max-w-[980px] space-y-4 px-4 sm:px-6">
        {/* 1. Competition Overview */}
        <FadeIn>
          <DropdownSection
            id="overview"
            icon={BookOpen}
            title="Competition Overview"
            isOpen={openSections.overview}
            onToggle={() => toggleSection("overview")}
          >
            <div className="space-y-4 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
              <p>
                The competition is open to all{" "}
                <strong className="font-semibold text-white">
                  Sri Lankan citizens
                </strong>{" "}
                with an interest in astrophotography, from{" "}
                <em className="italic text-slate-200">
                  school students to working professionals
                </em>
                .
              </p>
              <p>
                The competition is divided into{" "}
                <strong className="font-semibold text-white">
                  two separate tracks
                </strong>
                , and each individual may participate in{" "}
                <strong className="font-semibold text-white">
                  only one track
                </strong>
                . The{" "}
                <strong className="font-semibold text-white">
                  Young Competition
                </strong>{" "}
                is exclusively for individuals aged{" "}
                <strong className="font-semibold text-white">
                  18 or below
                </strong>
                , while the{" "}
                <strong className="font-semibold text-white">
                  Open Competition
                </strong>{" "}
                is open to anyone regardless of age. Participants aged 18 or
                below may choose to enter the Open Competition instead, provided
                they do not submit any entries to the Young Competition.
              </p>
            </div>
          </DropdownSection>
        </FadeIn>

        {/* 2. Competition Tracks (Two-Pill Toggle) */}
        <FadeIn>
          <DropdownSection
            id="tracks"
            icon={Sparkles}
            title="Competition Tracks"
            isOpen={openSections.tracks}
            onToggle={() => toggleSection("tracks")}
          >
            <div className="flex flex-col gap-4 border-b border-blue-200/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-blue-300/85">
                Select a Track to View Details
              </span>

              {/* Two-Pill Track Switcher */}
              <div
                role="tablist"
                aria-label="Competition Tracks"
                className="glass-capsule inline-flex w-full flex-col gap-1 rounded-2xl p-1.5 sm:w-auto sm:flex-row sm:rounded-full"
              >
                {TRACK_PILLS.map((pill) => {
                  const isActive = activeTrack === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      role="tab"
                      id={`tab-${pill.id.toLowerCase()}`}
                      aria-selected={isActive}
                      aria-controls={`panel-${pill.id.toLowerCase()}`}
                      onClick={() => setActiveTrack(pill.id)}
                      className={`relative rounded-xl px-4 py-2 text-xs font-semibold transition-colors duration-300 sm:rounded-full sm:px-5 sm:text-sm ${isActive
                        ? "text-white"
                        : "text-[#8FA8C8] hover:text-slate-100"
                        }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="competition-track-pill"
                          transition={INDICATOR_TRANSITION}
                          className="glass-pill-active absolute inset-0 rounded-xl sm:rounded-full"
                        />
                      )}
                      <span className="relative z-10">{pill.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {activeTrack === "YOUNG" ? (
                <motion.div
                  key="YOUNG"
                  role="tabpanel"
                  id="panel-young"
                  aria-labelledby="tab-young"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={PANEL_TRANSITION}
                  className="mt-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                      Age ≤ 18 as of Dec 31, 2026
                    </span>
                    <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                      Single Judging Pool
                    </span>
                    <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                      Max 5 Photographs Total
                    </span>
                  </div>

                  <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-white">
                      Eligibility and Entry Limits
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                      This track is exclusively for participants who are{" "}
                      <strong className="font-semibold text-white">
                        18 years of age or younger as of December 31, 2026
                      </strong>
                      . The Young Competition has no subcategories, and all
                      submitted photographs will be evaluated together in a{" "}
                      <strong className="font-semibold text-white">
                        single judging pool
                      </strong>
                      . Each competitor may submit a{" "}
                      <strong className="font-semibold text-white">
                        maximum of 5 photographs in total
                      </strong>
                      .
                    </p>
                  </div>

                  <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-white">
                      Awards
                    </h3>
                    <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Young Astrophotographer of the Year – Sri Lanka 2026
                        </strong>{" "}
                        will be awarded to the overall top performer of the
                        Young Competition, evaluated across all 5 of their
                        submissions.
                      </RuleBullet>
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Best Amateur Astrophotograph of the Year 2026 (Young
                          Category)
                        </strong>{" "}
                        will be awarded to the top individual photographs
                        selected from all Young Competition submissions,
                        recognizing{" "}
                        <strong className="font-semibold text-white">
                          1st Place, 1st Runner-Up, and 2nd Runner-Up
                        </strong>
                        .
                      </RuleBullet>
                    </ul>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="OPEN"
                  role="tabpanel"
                  id="panel-open"
                  aria-labelledby="tab-open"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={PANEL_TRANSITION}
                  className="mt-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                      All Ages · Sri Lankan Citizens
                    </span>
                    <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                      4 Categories
                    </span>
                    <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-[11px] text-blue-200">
                      Max 3 / Category · 12 Total
                    </span>
                  </div>

                  <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-white">
                      Eligibility and Entry Limits
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                      This track is open to all{" "}
                      <strong className="font-semibold text-white">
                        Sri Lankan citizens regardless of age
                      </strong>
                      , including participants aged 18 or below who choose not
                      to enter the Young Competition. Participants may submit a{" "}
                      <strong className="font-semibold text-white">
                        maximum of 3 photographs per category across 4
                        categories
                      </strong>
                      , allowing a{" "}
                      <strong className="font-semibold text-white">
                        maximum total of 12 photographs per competitor
                      </strong>
                      .
                    </p>
                  </div>

                  <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-white">
                      Categories
                    </h3>
                    <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Deep Sky Imaging
                        </strong>{" "}
                        covers photographs capturing objects beyond our Solar
                        System, including{" "}
                        <em className="italic text-slate-200">
                          galaxies, nebulae, star clusters, and other Deep Sky
                          Objects (DSOs)
                        </em>
                        .
                      </RuleBullet>
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Lunar, Solar, and Planetary Imaging
                        </strong>{" "}
                        covers photographs capturing objects and phenomena
                        within our Solar System, including{" "}
                        <em className="italic text-slate-200">
                          the Moon, the Sun, planets, asteroids, comets,
                          planetary alignments, and other Solar System events
                        </em>
                        .
                      </RuleBullet>
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Nightscapes
                        </strong>{" "}
                        covers wide-field compositions showcasing the night sky
                        and astronomical objects alongside terrestrial
                        landscapes, including{" "}
                        <em className="italic text-slate-200">
                          the Milky Way, constellations, wide-field night sky
                          photography, and star trails
                        </em>
                        .
                      </RuleBullet>
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          People and Space
                        </strong>{" "}
                        covers photographs illustrating the connection between
                        humans, technology, and astronomy, including{" "}
                        <em className="italic text-slate-200">
                          human-made objects related to space exploration, the
                          International Space Station (ISS), artificial
                          satellites, astronomy-related human activities, and
                          light pollution and its effects on the night sky
                        </em>
                        .
                      </RuleBullet>
                    </ul>
                  </div>

                  <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                    <h3 className="text-base font-semibold text-white">
                      Awards
                    </h3>
                    <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Astrophotographer of the Year – Sri Lanka 2026
                        </strong>{" "}
                        will be awarded to the overall top performer of the Open
                        Competition, evaluated across all categories and
                        submissions.
                      </RuleBullet>
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Best Astrophotograph of the Year 2026
                        </strong>{" "}
                        will be awarded to the top individual photographs
                        selected across the entire Open Competition, recognizing{" "}
                        <strong className="font-semibold text-white">
                          1st Place, 1st Runner-Up, and 2nd Runner-Up
                        </strong>
                        .
                      </RuleBullet>
                      <RuleBullet>
                        <strong className="font-semibold text-white">
                          Category Awards
                        </strong>{" "}
                        will be presented separately for each of the four
                        categories, recognizing{" "}
                        <strong className="font-semibold text-white">
                          Best Photograph, 1st Runner-Up, and 2nd
                          Runner-Up
                        </strong>
                        .
                      </RuleBullet>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </DropdownSection>
        </FadeIn>

        {/* 3. Special Awards */}
        <FadeIn>
          <DropdownSection
            id="special-awards"
            icon={Award}
            title="Special Awards"
            isOpen={openSections["special-awards"]}
            onToggle={() => toggleSection("special-awards")}
          >
            <p className="text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
              In addition to the main and category awards, three special awards
              will be presented across the competition. Participants who wish to
              be considered for any of these awards must select the{" "}
              <strong className="font-semibold text-white">
                corresponding checkboxes on the official submission form
              </strong>{" "}
              when uploading their entries.
            </p>

            <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
              <RuleBullet>
                <strong className="font-semibold text-white">
                  Most Popular Photograph
                </strong>{" "}
                will be awarded to the photograph that receives the highest
                number of public votes during the official voting period.
              </RuleBullet>
              <RuleBullet>
                <strong className="font-semibold text-white">
                  Best Mobile Photograph
                </strong>{" "}
                will be awarded to the finest astrophotograph captured using a
                mobile phone. Participants opting into this award must provide{" "}
                <strong className="font-semibold text-white">
                  complete mobile device specifications
                </strong>{" "}
                in the equipment section of the submission form.
              </RuleBullet>
              <RuleBullet>
                <strong className="font-semibold text-white">
                  Best Astroprocessor of the Year
                </strong>{" "}
                will be awarded to the participant who demonstrates exceptional
                astrophotography image processing skills across both
                pre-processing and post-processing stages. Participants opting
                into this award must submit a{" "}
                <strong className="font-semibold text-white">
                  comprehensive breakdown of their processing workflow
                </strong>
                .
              </RuleBullet>
            </ul>
          </DropdownSection>
        </FadeIn>

        {/* 4. General Guidelines */}
        <FadeIn>
          <DropdownSection
            id="guidelines"
            icon={Shield}
            title="General Guidelines"
            isOpen={openSections.guidelines}
            onToggle={() => toggleSection("guidelines")}
          >
            <ul className="space-y-4 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
              <RuleBullet>
                All submitted photographs must have been captured within the
                year 2026, specifically between{" "}
                <strong className="font-semibold text-white">
                  January 1, 2026, and December 31, 2026
                </strong>
                .
              </RuleBullet>
              <RuleBullet>
                The official submission portal opens on{" "}
                <strong className="font-semibold text-white">
                  December 14, 2026
                </strong>
                , and closes on{" "}
                <strong className="font-semibold text-white">
                  December 31, 2026, at 11:59 PM (SLST)
                </strong>
                . Competitors may edit, replace, or lock in their entries at any
                time until the portal closes on December 31, 2026, after which
                all submissions become final.
              </RuleBullet>
              <RuleBullet>
                All entries must be submitted{" "}
                <strong className="font-semibold text-white">
                  exclusively through the official web portal
                </strong>
                .
              </RuleBullet>
              <RuleBullet>
                Photographs captured using{" "}
                <em className="italic text-slate-200">
                  mobile phones, DSLR or mirrorless cameras, or dedicated
                  astronomy cameras
                </em>{" "}
                are accepted.
              </RuleBullet>
              <RuleBullet>
                Every submitted image must be{" "}
                <strong className="font-semibold text-white">
                  original work captured solely by the participant
                </strong>
                . Submitting photographs or composite elements taken by another
                person, downloaded from the internet, or sourced from external
                archives is{" "}
                <strong className="font-semibold text-white">
                  strictly prohibited
                </strong>
                .
              </RuleBullet>
              <RuleBullet>
                Data acquired via{" "}
                <em className="italic text-slate-200">
                  rented remote telescopes, shared online observatories, or
                  public astronomical archives
                </em>{" "}
                cannot be used. All data must be captured using equipment{" "}
                <strong className="font-semibold text-white">
                  directly operated by the participant
                </strong>
                .
              </RuleBullet>
              <RuleBullet>
                <strong className="font-semibold text-white">
                  Artificial intelligence (AI) generated or AI-enhanced images
                  are strictly prohibited.
                </strong>{" "}
                Any entry suspected of utilizing{" "}
                <em className="italic text-slate-200">
                  generative AI, AI upscaling, or AI detail-reconstruction tools
                </em>{" "}
                will be verified against raw data and disqualified if found in
                violation.
              </RuleBullet>
              <RuleBullet>
                Composite techniques such as{" "}
                <em className="italic text-slate-200">
                  foreground blends, focus blends, tracked-sky and
                  untracked-foreground blends, and astronomical sequence
                  compositions (such as lunar eclipse progressions)
                </em>{" "}
                are permitted, provided all exposures are captured from the{" "}
                <strong className="font-semibold text-white">
                  exact same physical location
                </strong>
                .
              </RuleBullet>
              <RuleBullet>
                <strong className="font-semibold text-white">
                  Artificial manipulations are strictly prohibited
                </strong>
                , including{" "}
                <em className="italic text-slate-200">
                  the addition of artificial HDR moons, replacing skies with
                  night sky exposures taken at a different location or time, or
                  inserting celestial objects not physically present in the
                  scene
                </em>
                .
              </RuleBullet>
              <RuleBullet>
                Entries containing{" "}
                <em className="italic text-slate-200">
                  watermarks, timestamps, dates, logos, borders, or text
                  overlays
                </em>{" "}
                will be{" "}
                <strong className="font-semibold text-white">rejected</strong>.
              </RuleBullet>
              <RuleBullet>
                All technical acquisition and workflow details must be accurate
                and complete, as this information is{" "}
                <strong className="font-semibold text-white">
                  directly evaluated during judging
                </strong>
                .
              </RuleBullet>
              <RuleBullet>
                <strong className="font-semibold text-white">
                  Full copyright remains with the photographer at all times.
                </strong>{" "}
                By submitting an entry, participants grant SEDS Juniors
                non-exclusive permission to display their photographs with
                proper photographer credit on the official SEDS Juniors website
                and social media channels for promotional and educational
                purposes.
              </RuleBullet>
              <RuleBullet>
                Participants who opt into the{" "}
                <strong className="font-semibold text-white">
                  Most Popular Photograph
                </strong>{" "}
                award grant SEDS Juniors permission to publish their submitted
                entries on official SEDS Juniors social media platforms strictly
                for public voting purposes.
              </RuleBullet>
            </ul>
          </DropdownSection>
        </FadeIn>

        {/* 5. Technical Specifications and Submission Requirements */}
        <FadeIn>
          <DropdownSection
            id="technical-specs"
            icon={Sliders}
            title="Technical Specifications and Submission Requirements"
            isOpen={openSections["technical-specs"]}
            onToggle={() => toggleSection("technical-specs")}
          >
            <div className="space-y-5">
              {/* Image File Requirements */}
              <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">
                  Image File Requirements
                </h3>
                <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  <RuleBullet>
                    Final submitted images must have a minimum resolution of{" "}
                    <strong className="font-semibold text-white">
                      Full HD (1920 &times; 1080 pixels)
                    </strong>{" "}
                    and a maximum file size of{" "}
                    <strong className="font-semibold text-white">
                      4 MB per image
                    </strong>
                    . If an uncompressed final image exceeds 4 MB, a
                    high-quality compressed version within the 4 MB limit must
                    be uploaded.
                  </RuleBullet>
                  <RuleBullet>
                    All image files must be submitted in{" "}
                    <CodeTag>.jpg</CodeTag> or <CodeTag>.jpeg</CodeTag> format
                    using the <CodeTag>sRGB</CodeTag> color profile.
                  </RuleBullet>
                </ul>
              </div>

              {/* Required Submission Metadata */}
              <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">
                  Required Submission Metadata
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  Along with each uploaded photograph, participants must provide
                  complete and accurate information covering the following
                  details:
                </p>
                <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  <RuleBullet>
                    Participants must enter the{" "}
                    <em className="italic text-slate-200">
                      image title, a brief description of the subject, the
                      shooting location, the date or dates of capture, and the
                      sky conditions during the session
                    </em>
                    .
                  </RuleBullet>
                  <RuleBullet>
                    Participants must list all equipment used, including the{" "}
                    <em className="italic text-slate-200">
                      camera or mobile phone model, optical tube assembly (OTA)
                      or lens, mount, guide scope, and guide camera
                    </em>{" "}
                    where applicable.
                  </RuleBullet>
                  <RuleBullet>
                    Participants must record key acquisition settings, including{" "}
                    <em className="italic text-slate-200">
                      focal length, ISO speed or gain, aperture, single-frame
                      exposure time, and total integration time
                    </em>
                    .
                  </RuleBullet>
                  <RuleBullet>
                    If stacking was performed, participants must specify the
                    total number of subframes used across light frames and
                    calibration frames (<CodeTag>Lights</CodeTag>,{" "}
                    <CodeTag>Darks</CodeTag>, <CodeTag>Biases</CodeTag>,{" "}
                    <CodeTag>Flats</CodeTag>, and <CodeTag>Dark Flats</CodeTag>
                    ), along with the combined total integration time.
                  </RuleBullet>
                  <RuleBullet>
                    Participants must describe their{" "}
                    <strong className="font-semibold text-white">
                      complete image processing workflow
                    </strong>
                    , detailing all pre-processing and post-processing steps as
                    well as the software used.
                  </RuleBullet>
                </ul>
              </div>

              {/* Raw Data and Verification Proof */}
              <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">
                  Raw Data and Verification Proof
                </h3>
                <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  <RuleBullet>
                    Participants must submit a valid Google Drive link with
                    sharing permissions set to{" "}
                    <strong className="font-semibold text-white">
                      &ldquo;Anyone with the link can view&rdquo;
                    </strong>{" "}
                    containing verification proof for every submitted entry.
                  </RuleBullet>
                  <RuleBullet>
                    For stacked images, the Google Drive folder must include the{" "}
                    <strong className="font-semibold text-white">
                      original unedited subframes
                    </strong>{" "}
                    (<CodeTag>Lights</CodeTag> and calibration frames). For
                    single-exposure images, the folder must include the{" "}
                    <strong className="font-semibold text-white">
                      original unedited RAW file or straight-out-of-camera
                      original image
                    </strong>{" "}
                    with zero processing applied.
                  </RuleBullet>
                  <RuleBullet>
                    The Google Drive folder must also include a{" "}
                    <em className="italic text-slate-200">
                      photograph of the participant&apos;s imaging setup on
                      location or screenshots documenting their image processing
                      workflow
                    </em>
                    .
                  </RuleBullet>
                </ul>
              </div>
            </div>
          </DropdownSection>
        </FadeIn>

        {/* 6. Judging Criteria */}
        <FadeIn>
          <DropdownSection
            id="judging-criteria"
            icon={Scale}
            title="Judging Criteria"
            isOpen={openSections["judging-criteria"]}
            onToggle={() => toggleSection("judging-criteria")}
          >
            <p className="text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
              All eligible entries will be evaluated by an{" "}
              <strong className="font-semibold text-white">
                independent panel of judges
              </strong>{" "}
              appointed by SEDS Juniors.
            </p>

            <div className="mt-5 space-y-5">
              {/* Evaluation Criteria */}
              <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">
                  Evaluation Criteria
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  Judges will assess each submission across the following core
                  areas:
                </p>
                <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Technical Execution
                    </strong>{" "}
                    evaluates{" "}
                    <em className="italic text-slate-200">
                      focus accuracy, tracking precision, exposure balance,
                      noise control, calibration quality, and the effective
                      utilization of the participant&apos;s equipment
                    </em>
                    .
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Image Processing Quality
                    </strong>{" "}
                    evaluates{" "}
                    <em className="italic text-slate-200">
                      natural color calibration, dynamic range management,
                      detail preservation without over-sharpening or artifacts,
                      and adherence to authentic astrophotography processing
                      standards
                    </em>
                    .
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Composition and Visual Impact
                    </strong>{" "}
                    evaluates{" "}
                    <em className="italic text-slate-200">
                      framing, balance between celestial and terrestrial
                      elements (where applicable), aesthetic appeal, and overall
                      visual storytelling
                    </em>
                    .
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Scientific and Astronomical Value
                    </strong>{" "}
                    evaluates{" "}
                    <em className="italic text-slate-200">
                      the rarity, timing, or astronomical significance of the
                      captured target or phenomenon, as well as the accuracy of
                      the accompanying astronomical description
                    </em>
                    .
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Workflow Transparency and Authenticity
                    </strong>{" "}
                    evaluates{" "}
                    <em className="italic text-slate-200">
                      the completeness of the submitted acquisition metadata,
                      clarity of the processing documentation, and verification
                      against the raw capture files
                    </em>
                    .
                  </RuleBullet>
                </ul>
              </div>

              {/* Selection of Category and Overall Winners */}
              <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">
                  Selection of Category and Overall Winners
                </h3>
                <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Young Competition:
                    </strong>{" "}
                    All entries in the Young Competition are judged in a single
                    pool to determine 1st Place, 1st Runner-Up, and 2nd
                    Runner-Up for Best Amateur Astrophotograph of the Year 2026.
                    The title of{" "}
                    <strong className="font-semibold text-white">
                      Young Astrophotographer of the Year – Sri Lanka 2026
                    </strong>{" "}
                    is awarded to the participant who achieves the highest
                    cumulative evaluation across all of their submitted entries
                    (up to 5 images).
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Open Competition:
                    </strong>{" "}
                    Entries within each of the four categories are judged
                    independently to determine the category winner,
                    1st Runner-Up, and 2nd Runner-Up. The highest-scoring
                    individual photographs across all four categories are then
                    compared to award 1st Place, 1st Runner-Up, and 2nd
                    Runner-Up for Best Astrophotograph of the Year 2026. The
                    title of{" "}
                    <strong className="font-semibold text-white">
                      Astrophotographer of the Year – Sri Lanka 2026
                    </strong>{" "}
                    is awarded to the participant demonstrating the highest
                    overall consistency and excellence across their portfolio of
                    submissions.
                  </RuleBullet>
                </ul>
              </div>

              {/* Distribution of Special Awards */}
              <div className="glass-subtle rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-white">
                  Distribution of Special Awards
                </h3>
                <ul className="mt-3.5 space-y-3.5 text-sm leading-relaxed text-[#B8CBE3] sm:text-[15px]">
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Most Popular Photograph
                    </strong>{" "}
                    is decided solely by verified public votes cast on official
                    SEDS Juniors social media platforms among all opted-in
                    entries, independent of the judging panel&apos;s technical
                    scores.
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Best Mobile Photograph
                    </strong>{" "}
                    is selected by the judging panel from all opted-in entries
                    captured exclusively on a smartphone or mobile device,
                    evaluated on technical execution and visual impact within
                    the capabilities of mobile hardware.
                  </RuleBullet>
                  <RuleBullet>
                    <strong className="font-semibold text-white">
                      Best Astroprocessor of the Year
                    </strong>{" "}
                    is selected by the judging panel from all opted-in entries
                    across both tracks, focusing specifically on{" "}
                    <em className="italic text-slate-200">
                      raw data calibration, noise reduction, signal extraction,
                      color balance, and the clarity of the submitted processing
                      workflow
                    </em>
                    .
                  </RuleBullet>
                </ul>
              </div>
            </div>
          </DropdownSection>
        </FadeIn>

        <FadeIn className="mt-10 flex justify-center">
          <Link
            href="/submit"
            className="cta-primary inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold"
          >
            Proceed to Submission Portal
            <ArrowRight className="h-4 w-4" />
          </Link>
        </FadeIn>
      </div>
    </div>
  );
}
