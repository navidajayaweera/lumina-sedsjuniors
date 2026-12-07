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

export const WHATSAPP_COMMUNITY_URL =
  process.env.NEXT_PUBLIC_WHATSAPP_URL ||
  "https://chat.whatsapp.com/placeholder-lumina26";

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

export const MAX_PROCESSED_BYTES = 25 * 1024 * 1024;
export const MAX_RAW_BYTES = 150 * 1024 * 1024;
export const MAX_MASTER_BYTES = 200 * 1024 * 1024;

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
      "Galaxies, star clusters, nebulae, and all deep-sky objects beyond our solar system.",
    awards: ["Category Winner", "Runner-up", "2nd Runner-up"],
  },
  {
    id: "SOLAR_SYSTEM",
    name: "Lunar, Solar & Planetary Imaging",
    shortName: "Solar System",
    description:
      "Moon, Sun (with certified safety filters), planets, asteroids, alignments, comets, and meteors.",
    awards: ["Category Winner", "Runner-up", "2nd Runner-up"],
  },
  {
    id: "NIGHTSCAPES",
    name: "Nightscapes",
    shortName: "Nightscapes",
    description:
      "Wide-field imaging, Milky Way core, constellations, and star trails integrated with terrestrial landscapes.",
    awards: ["Category Winner", "Runner-up", "2nd Runner-up"],
  },
  {
    id: "PEOPLE_AND_SPACE",
    name: "People and Space",
    shortName: "People & Space",
    description:
      "Human presence, astronomical instrumentation, ISS transits, and light pollution awareness.",
    awards: ["Category Winner", "Runner-up", "2nd Runner-up"],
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
      "Evaluated through verified public choice engagement between Dec 28, 2026 and Jan 1, 2027.",
  },
  {
    id: "BEST_MOBILE",
    title: "Best Mobile Photograph",
    detail:
      "Exclusively recognizes astrophotographs captured solely using smartphone camera hardware.",
  },
  {
    id: "BEST_ASTROPROCESSOR",
    title: "Best Astroprocessor of the Year",
    detail:
      "Awarded for technical mastery in calibration, stacking, noise reduction, and natural color preservation.",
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
      "Natural color balance, detail retrieval, and absence of over-sharpening halos or artifacts.",
  },
  {
    key: "composition_aesthetics",
    title: "Composition & Aesthetics",
    maxPoints: 25,
    focus:
      "Framing, foreground alignment for nightscapes, visual impact, and creative balance.",
  },
  {
    key: "difficulty_execution",
    title: "Difficulty & Execution",
    maxPoints: 20,
    focus:
      "Target challenge, equipment constraints, sky conditions, and acquisition depth.",
  },
] as const;

export const PERMISSIBLE_PROCESSING = [
  "Basic exposure, contrast, white balance, and tone curve adjustments",
  "Image stacking using light, dark, flat, and bias calibration frames",
  "Star reduction, background gradient flattening, and noise reduction",
  "Cropping and optical lens distortion correction",
] as const;

export const PROHIBITED_PROCESSING = [
  "Adding celestial objects not present in the original exposure (e.g., pasted Moon or Milky Way)",
  "AI scene generation, generative fill, or synthetic star/nebula fabrication",
  "Using third-party stock data or remote commercial observatories (e.g., iTelescope, Chilescope)",
  "Extreme over-manipulation that creates scientifically inaccurate features",
] as const;

export const TIMELINE_MILESTONES = [
  {
    id: "concept",
    title: "Concept, Requisition & Documentation",
    startDate: "2026-11-12",
    endDate: "2026-11-24",
    dateLabel: "Nov 12 – Nov 24, 2026",
    deliverable: "Approved Proposal & Competition Framework",
  },
  {
    id: "pr-launch",
    title: "PR Campaign & Registration Opening",
    startDate: "2026-11-30",
    endDate: "2026-12-02",
    dateLabel: "Nov 30 – Dec 02, 2026",
    deliverable: "Official Launch & Registration Access",
  },
  {
    id: "webinars",
    title: "Educational Webinar Series via Zoom",
    startDate: "2026-12-01",
    endDate: "2026-12-20",
    dateLabel: "Dec 01 – Dec 20, 2026",
    deliverable: "Three Technical Modules with Local & International Speakers",
  },
  {
    id: "submissions",
    title: "Official Submission Window",
    startDate: "2026-12-02",
    endDate: "2026-12-28",
    dateLabel: "Dec 02 – Dec 28, 2026",
    deliverable: "Digital Submission Intake & RAW Verification (Closes Dec 28)",
  },
  {
    id: "voting",
    title: "Public Choice Voting Window",
    startDate: "2026-12-28",
    endDate: "2027-01-01",
    dateLabel: "Dec 28, 2026 – Jan 01, 2027",
    deliverable: "Shortlisted Exhibition & People's Choice Selection",
  },
  {
    id: "judging",
    title: "Expert Panel Evaluation",
    startDate: "2026-12-28",
    endDate: "2027-01-04",
    dateLabel: "Dec 28, 2026 – Jan 04, 2027",
    deliverable: "100-Point Marksheet Verification & RAW Audits",
  },
  {
    id: "results",
    title: "Official Winners Announcement",
    startDate: "2027-01-08",
    endDate: "2027-01-08",
    dateLabel: "Jan 08, 2027",
    deliverable: "Astrophotographer of the Year Sri Lanka 2026 Reveal",
  },
  {
    id: "ceremony",
    title: "Virtual Awarding Ceremony & Wrap-Up",
    startDate: "2027-01-09",
    endDate: "2027-01-09",
    dateLabel: "Jan 09, 2027",
    deliverable: "Certificates, Keytags, Trophies & Official Conclusion",
  },
] as const;

export const ORGANIZING_COMMITTEE = [
  {
    id: "shalini",
    name: "Shalini Vihansa",
    role: "Event Manager / Project Chairman",
    phone: "+94 75 610 8277",
    email: OFFICIAL_EMAIL,
    responsibility:
      "Overall competition governance, partner coordination, and awards execution.",
    isPlaceholder: false,
  },
  {
    id: "navida",
    name: "Navida Jayaweera",
    role: "Secretary / Chapter Chairman",
    phone: "+94 77 635 5059",
    email: OFFICIAL_EMAIL,
    responsibility:
      "SEDS Juniors administration, judging panel logistics, and participant communications.",
    isPlaceholder: false,
  },
  {
    id: "oc-tech",
    name: "Organizing Committee — Technical Lead",
    role: "Submission Portal & RAW Verification",
    phone: "Contact via official email",
    email: OFFICIAL_EMAIL,
    responsibility:
      "EXIF telemetry verification, file format support, and portal troubleshooting.",
    isPlaceholder: true,
  },
  {
    id: "oc-webinars",
    name: "Organizing Committee — Outreach & Webinars",
    role: "Webinar Series & School Liaison",
    phone: "Contact via official email",
    email: OFFICIAL_EMAIL,
    responsibility:
      "Zoom session coordination, school astronomy club onboarding, and WhatsApp community.",
    isPlaceholder: true,
  },
] as const;

export const SOCIAL_CHANNELS = [
  {
    name: "YouTube",
    handle: "SEDS Sri Lanka",
    href: "https://www.youtube.com/@SEDSSriLanka",
  },
  {
    name: "Instagram",
    handle: "@sedsjuniors",
    href: "https://www.instagram.com/",
  },
  {
    name: "X (Twitter)",
    handle: "@SEDSSriLanka",
    href: "https://x.com/",
  },
  {
    name: "LinkedIn",
    handle: "SEDS Sri Lanka",
    href: "https://www.linkedin.com/",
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
