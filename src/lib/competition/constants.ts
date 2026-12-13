export type CompetitionTrack = "YOUNG" | "OPEN";

export type OpenCategory =
  | "DEEP_SKY"
  | "SOLAR_SYSTEM"
  | "NIGHTSCAPES"
  | "PEOPLE_AND_SPACE";

export type SubmissionCategory = OpenCategory | "YOUNG_GENERAL";

export type SubmissionStatus =
  | "PENDING_VERIFICATION"
  | "APPROVED"
  | "SHORTLISTED"
  | "DISQUALIFIED"
  | "WITHDRAWN";

export const OFFICIAL_EMAIL = "sedsjuniors@gmail.com";

export const CAPTURE_WINDOW = {
  start: "2026-01-01",
  end: "2026-12-31",
  youngDobCutoff: "2008-01-01", // Age <= 18 as of December 31, 2026
} as const;

export const ENTRY_LIMITS = {
  YOUNG_MAX_TOTAL: 5,
  OPEN_MAX_PER_CATEGORY: 3,
  OPEN_MAX_TOTAL: 12,
} as const;

export const ALLOWED_PROCESSED_EXTENSIONS = [".jpg", ".jpeg"];
export const ALLOWED_RAW_EXTENSIONS = [
  ".cr2",
  ".cr3",
  ".nef",
  ".arw",
  ".dng",
  ".orf",
  ".raf",
  ".rw2",
  ".pef",
  ".tiff",
  ".tif",
  ".jpg",
  ".jpeg",
];
export const ALLOWED_MASTER_EXTENSIONS = [
  ".tiff",
  ".tif",
  ".fits",
  ".fit",
  ".xisf",
  ".png",
];

export const MAX_PROCESSED_BYTES = 4 * 1024 * 1024; // 4 MB per Official Rules
export const MIN_IMAGE_LONG_EDGE = 1920; // Full HD 1920 x 1080 minimum
export const MIN_IMAGE_SHORT_EDGE = 1080;
export const MAX_RAW_BYTES = 50 * 1024 * 1024; // 50 MB (legacy private RAW bucket limit)
export const MAX_MASTER_BYTES = 50 * 1024 * 1024; // 50 MB

export const OPEN_CATEGORIES: {
  id: OpenCategory;
  name: string;
  shortName: string;
  description: string;
  awards: string[];
}[] = [
    {
      id: "DEEP_SKY",
      name: "Deep Sky Imaging",
      shortName: "Deep Sky",
      description:
        "Photographs capturing objects beyond our Solar System, including galaxies, nebulae, star clusters, and other Deep Sky Objects (DSOs).",
      awards: ["Best Photograph", "1st Runner-Up", "2nd Runner-Up"],
    },
    {
      id: "SOLAR_SYSTEM",
      name: "Lunar, Solar, and Planetary Imaging",
      shortName: "Solar System",
      description:
        "Photographs capturing objects and phenomena within our Solar System, including the Moon, the Sun, planets, asteroids, comets, planetary alignments, and other Solar System events.",
      awards: ["Best Photograph", "1st Runner-Up", "2nd Runner-Up"],
    },
    {
      id: "NIGHTSCAPES",
      name: "Nightscapes",
      shortName: "Nightscapes",
      description:
        "Wide-field compositions showcasing the night sky and astronomical objects alongside terrestrial landscapes, including the Milky Way, constellations, wide-field night sky photography, and star trails.",
      awards: ["Best Photograph", "1st Runner-Up", "2nd Runner-Up"],
    },
    {
      id: "PEOPLE_AND_SPACE",
      name: "People and Space",
      shortName: "People & Space",
      description:
        "Photographs illustrating the connection between humans, technology, and astronomy, including human-made objects related to space exploration, the International Space Station (ISS), artificial satellites, astronomy-related human activities, and light pollution and its effects on the night sky.",
      awards: ["Best Photograph", "1st Runner-Up", "2nd Runner-Up"],
    },
  ];

export const YOUNG_SUBJECT_TAGS = [
  "Deep Sky",
  "Solar System",
  "Nightscapes",
  "People & Space",
  "Mobile Astrophotography",
] as const;

export const SPECIAL_OPEN_AWARDS = [
  {
    id: "MOST_POPULAR",
    title: "Most Popular Photograph",
    detail:
      "Awarded to the photograph that receives the highest number of public votes during the official voting period (January 4–8, 2027).",
  },
  {
    id: "BEST_MOBILE",
    title: "Best Mobile Photograph",
    detail:
      "Awarded to the finest astrophotograph captured using a mobile phone. Opt-in participants must provide complete mobile device specifications.",
  },
  {
    id: "BEST_ASTROPROCESSOR",
    title: "Best Astroprocessor of the Year",
    detail:
      "Awarded to the participant demonstrating exceptional astrophotography image processing skills across both pre-processing and post-processing stages.",
  },
] as const;

export const JUDGING_RUBRIC = [
  {
    key: "technical_quality",
    title: "Technical Execution",
    maxPoints: 25,
    focus:
      "Focus accuracy, tracking precision, exposure balance, noise control, calibration quality, and effective utilization of equipment.",
  },
  {
    key: "processing_skill",
    title: "Image Processing Quality",
    maxPoints: 25,
    focus:
      "Natural color calibration, dynamic range management, detail preservation without over-sharpening or artifacts, and authentic processing standards.",
  },
  {
    key: "composition_aesthetics",
    title: "Composition & Visual Impact",
    maxPoints: 20,
    focus:
      "Framing, balance between celestial and terrestrial elements, aesthetic appeal, and overall visual storytelling.",
  },
  {
    key: "scientific_value",
    title: "Scientific & Astronomical Value",
    maxPoints: 15,
    focus:
      "Rarity, timing, or astronomical significance of the captured target or phenomenon, and accuracy of the accompanying description.",
  },
  {
    key: "workflow_authenticity",
    title: "Workflow Transparency & Authenticity",
    maxPoints: 15,
    focus:
      "Completeness of submitted acquisition metadata, clarity of processing documentation, and verification against raw capture files.",
  },
] as const;

export const PERMISSIBLE_PROCESSING = [
  "Basic exposure, contrast, white balance, and tone curve adjustments",
  "Image stacking (light, dark, flat, and bias frames) to reduce noise",
  "Star reduction, background flattening, and noise reduction techniques",
  "Cropping and lens distortion correction",
] as const;

export const PROHIBITED_PROCESSING = [
  "Adding celestial objects not present in the original exposure (e.g., pasting a fake Moon or Milky Way into a landscape)",
  "AI-based scene generation or generative fill",
  "Use of stock photos or third-party telescope data (e.g., remote commercial observatories like iTelescope or Chilescope)",
  "Extreme over-manipulation that creates scientifically inaccurate features",
] as const;

export const OFFICIAL_WEBINAR_MODULES = [
  {
    id: "module-1",
    moduleCode: "Module 1",
    title: "Foundations of Astrophotography",
    description:
      "Equipment selection (DSLR, Mirrorless, Smartphone, Telescopes), tripod setups, exposure dynamics, and focusing techniques.",
  },
  {
    id: "module-2",
    moduleCode: "Module 2",
    title: "Deep-Sky & Solar System Imaging",
    description:
      "Planetary capturing, tracking mounts, polar alignment, and exposure calibration.",
  },
  {
    id: "module-3",
    moduleCode: "Module 3",
    title: "Post-Processing & Data Reduction",
    description:
      "Stacking algorithms, noise reduction, color calibration, stretch techniques, and ethics in processing.",
  },
] as const;

export const TIMELINE_MILESTONES = [
  {
    id: "project-intro",
    title: "Project Intro & Initialization",
    startDate: "2026-12-01",
    endDate: "2026-12-14",
    dateLabel: "December 1st – 2nd Week, 2026",
    deliverable: "Official competition launch, guidelines release, and participant onboarding.",
  },
  {
    id: "submissions-open",
    title: "Submissions Open",
    startDate: "2026-12-14",
    endDate: "2026-12-14",
    dateLabel: "December 14, 2026",
    deliverable: "Official web submission portal opens for Young and Open Competition entries.",
  },
  {
    id: "submissions-close",
    title: "Submissions Close",
    startDate: "2026-12-31",
    endDate: "2026-12-31",
    dateLabel: "December 31, 2026 · 11:59 PM (SLST)",
    deliverable: "Portal closes and all submitted entries become final.",
  },
  {
    id: "submission-review",
    title: "Submission Review & Finalization",
    startDate: "2027-01-01",
    endDate: "2027-01-07",
    dateLabel: "January 1st Week, 2027",
    deliverable: "Raw data verification, metadata checks, and eligibility finalization.",
  },
  {
    id: "popular-voting",
    title: "Most Popular Voting Period",
    startDate: "2027-01-04",
    endDate: "2027-01-08",
    dateLabel: "January 4 – 8, 2027",
    deliverable: "Public voting on official SEDS Juniors social media platforms for opted-in entries.",
  },
  {
    id: "judging-period",
    title: "Judging Period",
    startDate: "2027-01-01",
    endDate: "2027-01-14",
    dateLabel: "January 1st – 2nd Week, 2027",
    deliverable: "Independent judging panel evaluates all eligible submissions across tracks and categories.",
  },
  {
    id: "results-released",
    title: "Results Released",
    startDate: "2027-01-15",
    endDate: "2027-01-21",
    dateLabel: "January 3rd Week, 2027",
    deliverable: "Official announcement of track winners, category awards, and special award recipients.",
  },
] as const;

export const ORGANIZING_COMMITTEE = [
  {
    id: "shalini",
    name: "Shalini Vihansa",
    role: "Project Chairperson",
    email: "shalinivihansa06@gmail.com",
  },
  {
    id: "navida",
    name: "Navida Jayaweera",
    role: "Chapter Chairperson",
    email: "navidajayaweera2006@gmail.com",
  },
] as const;

export const SOCIAL_LINKS = [
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/sedsjuniorssl/",
  },
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/sedsjuniorssl/",
  },
  {
    id: "x",
    label: "X",
    href: "https://x.com/SEDSJuniorsSL",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "https://youtube.com/@sedsjuniors/",
  },
  {
    id: "whatsapp",
    label: "WhatsApp Channel",
    href: "https://whatsapp.com/channel/0029VbBrhP9AYlUOeBy7xD3p",
  },
] as const;

export const SRI_LANKA_DISTRICTS = [
  "Ampara",
  "Anuradhapura",
  "Badulla",
  "Batticaloa",
  "Colombo",
  "Galle",
  "Gampaha",
  "Hambantota",
  "Jaffna",
  "Kalutara",
  "Kandy",
  "Kegalle",
  "Kilinochchi",
  "Kurunegala",
  "Mannar",
  "Matale",
  "Matara",
  "Monaragala",
  "Mullaitivu",
  "Nuwara Eliya",
  "Polonnaruwa",
  "Puttalam",
  "Ratnapura",
  "Trincomalee",
  "Vavuniya",
] as const;
