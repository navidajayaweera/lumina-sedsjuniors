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
export const MAX_PROCESSED_BYTES = 4 * 1024 * 1024; // 4 MB per Official Rules
export const MIN_IMAGE_LONG_EDGE = 1920; // Full HD 1920 x 1080 minimum
export const MIN_IMAGE_SHORT_EDGE = 1080;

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

export const TIMELINE_MILESTONES = [
  {
    id: "project-intro",
    title: "Project Intro & Initialization",
    startDate: "2026-12-01",
    endDate: "2026-12-14",
    dateLabel: "December 1st – 2nd Week, 2026",
    deliverable:
      "Official competition launch, guidelines release, and participant onboarding.",
  },
  {
    id: "submissions-open",
    title: "Submissions Open",
    startDate: "2026-12-14",
    endDate: "2026-12-14",
    dateLabel: "December 14, 2026",
    deliverable:
      "Official web submission portal opens for Young and Open Competition entries.",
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
    deliverable:
      "Raw data verification, metadata checks, and eligibility finalization.",
  },
  {
    id: "popular-voting",
    title: "Most Popular Voting Period",
    startDate: "2027-01-04",
    endDate: "2027-01-08",
    dateLabel: "January 4 – 8, 2027",
    deliverable:
      "Public voting on official SEDS Juniors social media platforms for opted-in entries.",
  },
  {
    id: "judging-period",
    title: "Judging Period",
    startDate: "2027-01-01",
    endDate: "2027-01-14",
    dateLabel: "January 1st – 2nd Week, 2027",
    deliverable:
      "Independent judging panel evaluates all eligible submissions across tracks and categories.",
  },
  {
    id: "results-released",
    title: "Results Released",
    startDate: "2027-01-15",
    endDate: "2027-01-21",
    dateLabel: "January 3rd Week, 2027",
    deliverable:
      "Official announcement of track winners, category awards, and special award recipients.",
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
