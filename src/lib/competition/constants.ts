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
  end: "2026-12-28",
  youngDobCutoff: "2007-12-29", // Age <= 18 on December 28, 2026
} as const;

export const ENTRY_LIMITS = {
  YOUNG_MAX_TOTAL: 5,
  OPEN_MAX_PER_CATEGORY: 3,
  OPEN_MAX_TOTAL: 12,
} as const;

export const ALLOWED_PROCESSED_EXTENSIONS = [".jpg", ".jpeg", ".png"];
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

export const MAX_PROCESSED_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_RAW_BYTES = 50 * 1024 * 1024; // 50 MB (Supabase Storage limit)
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
      "Galaxies, star clusters, nebulae, and all deep-sky objects (DSO).",
    awards: ["Category Best Photograph", "Runner-up", "2nd Runner-up"],
  },
  {
    id: "SOLAR_SYSTEM",
    name: "Lunar / Solar & Planetary Imaging",
    shortName: "Solar System",
    description:
      "Moon, Sun (with appropriate filters), planets, asteroids, alignments, comets, and meteors.",
    awards: ["Category Best Photograph", "Runner-up", "2nd Runner-up"],
  },
  {
    id: "NIGHTSCAPES",
    name: "Nightscapes",
    shortName: "Nightscapes",
    description:
      "Wide-field imaging, Milky Way, constellations, star trails, and celestial events integrated with terrestrial landscapes.",
    awards: ["Category Best Photograph", "Runner-up", "2nd Runner-up"],
  },
  {
    id: "PEOPLE_AND_SPACE",
    name: "People and Space",
    shortName: "People & Space",
    description:
      "Man-made structures/activities and astronomy, ISS transits/passes, and light pollution.",
    awards: ["Category Best Photograph", "Runner-up", "2nd Runner-up"],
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
      "Public Choice award evaluated via public voting between December 28, 2026 and January 1, 2027.",
  },
  {
    id: "BEST_MOBILE",
    title: "Best Mobile Photograph",
    detail: "Recognizes the best mobile astrophotography entry.",
  },
  {
    id: "BEST_ASTROPROCESSOR",
    title: "Best Astroprocessor of the Year",
    detail:
      "Awarded for the best astrophotography pre- and post-processing discipline.",
  },
] as const;

export const JUDGING_RUBRIC = [
  {
    key: "technical_quality",
    title: "Technical Quality",
    maxPoints: 30,
    focus:
      "Focus accuracy, signal-to-noise ratio, star trailing control, and tracking precision.",
  },
  {
    key: "processing_skill",
    title: "Processing Skill",
    maxPoints: 25,
    focus:
      "Natural color balance, detail retrieval, and lack of processing artifacts/halos.",
  },
  {
    key: "composition_aesthetics",
    title: "Composition & Aesthetics",
    maxPoints: 25,
    focus:
      "Framing, foreground alignment (for nightscapes), visual impact, and creativity.",
  },
  {
    key: "difficulty_execution",
    title: "Difficulty & Execution",
    maxPoints: 20,
    focus:
      "Target challenge, equipment constraints, acquisition conditions, and detail depth.",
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
    id: "concept",
    title: "Concept & Requisition",
    startDate: "2026-11-12",
    endDate: "2026-11-24",
    dateLabel: "Nov 12 – Nov 24, 2026",
    deliverable: "Approved Proposal & Requisition Form",
  },
  {
    id: "pr-launch",
    title: "PR Campaign Launch",
    startDate: "2026-11-30",
    endDate: "2026-12-02",
    dateLabel: "Nov 30 – Dec 02, 2026",
    deliverable: "Promotional Flyers & Registration Forms",
  },
  {
    id: "webinars",
    title: "Educational Webinars",
    startDate: "2026-12-01",
    endDate: "2026-12-20",
    dateLabel: "Dec 01 – Dec 20, 2026",
    deliverable: "3 Tech Sessions via Zoom",
  },
  {
    id: "submissions",
    title: "Submissions Window",
    startDate: "2026-12-02",
    endDate: "2026-12-28",
    dateLabel: "Dec 02 – Dec 28, 2026",
    deliverable: "Digital Submission Intake Portal",
  },
  {
    id: "voting",
    title: "Public Voting Window",
    startDate: "2026-12-28",
    endDate: "2027-01-01",
    dateLabel: "Dec 28, 2026 – Jan 01, 2027",
    deliverable: "Social Media Engagement Track",
  },
  {
    id: "judging",
    title: "Panel Evaluation",
    startDate: "2026-12-28",
    endDate: "2027-01-04",
    dateLabel: "Dec 28, 2026 – Jan 04, 2027",
    deliverable: "Verified Marksheets & Judge Feedback",
  },
  {
    id: "results",
    title: "Results Announcement",
    startDate: "2027-01-08",
    endDate: "2027-01-08",
    dateLabel: "Jan 08, 2027",
    deliverable: "Winners Announcement Flyer",
  },
  {
    id: "ceremony",
    title: "Official Conclusion",
    startDate: "2027-01-09",
    endDate: "2027-01-09",
    dateLabel: "Jan 09, 2027",
    deliverable: "Certificate Distribution & Event Wrap-up",
  },
] as const;

export const ORGANIZING_COMMITTEE = [
  {
    id: "shalini",
    name: "Shalini Vihansa",
    role: "Event Manager / Project Chairman",
    phone: "+94 75 610 8277",
    email: OFFICIAL_EMAIL,
  },
  {
    id: "navida",
    name: "Navida Jayaweera",
    role: "Secretary / Chapter Chairman",
    phone: "+94 77 635 5059",
    email: OFFICIAL_EMAIL,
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
