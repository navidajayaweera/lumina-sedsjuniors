import type { CompetitionTrack, SubmissionCategory, SubmissionStatus } from "../competition/constants";

export interface GallerySubmission {
  id: string;
  entryCode: string;
  competitorEmail: string;
  photographerName: string;
  affiliation: string;
  district: string;
  track: CompetitionTrack;
  category: SubmissionCategory;
  subjectTag: string;
  title: string;
  description: string;
  captureDate: string;
  captureLocation: string;
  isMobileCapture: boolean;
  astroprocessorOptIn: boolean;
  imageUrl: string;
  rawFileName: string;
  masterFileName?: string;
  cameraModel: string;
  opticsModel: string;
  focalLengthMm: string;
  mountTracker: string;
  iso: string;
  shutterExposure: string;
  apertureF: string;
  processingSoftware: string;
  processingNotes: string;
  status: SubmissionStatus;
  moderationNote?: string;
  votes: number;
  awardLabel?: string;
  awardPlacement?: "CHAMPION" | "WINNER" | "RUNNER_UP" | "SECOND_RUNNER_UP" | "SPECIAL";
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  tag: "SUBMISSIONS" | "WEBINARS" | "JUDGING" | "RESULTS" | "COMMUNITY";
  isPinned: boolean;
  ctaLabel?: string;
  ctaHref?: string;
  publishedAt: string;
}

export interface WebinarItem {
  id: string;
  moduleCode: string;
  title: string;
  description: string;
  scheduledStart: string;
  scheduledEnd: string;
  dateLabel: string;
  timeLabel: string;
  status: "UPCOMING" | "LIVE" | "RECORDED";
  zoomUrl: string;
  youtubeReplayUrl: string;
  speakerNames: string[];
}

export interface SpeakerItem {
  id: string;
  name: string;
  roleTitle: string;
  affiliation: string;
  country: string;
  bio: string;
  topics: string[];
  isPlaceholder?: boolean;
}

export interface JudgeMark {
  submissionId: string;
  technicalQuality: number;
  processingSkill: number;
  compositionAesthetics: number;
  difficultyExecution: number;
  comments: string;
}

export const INITIAL_SUBMISSIONS: GallerySubmission[] = [
  {
    id: "sub-01",
    entryCode: "LUM26-OPN-DSO-001",
    competitorEmail: "demo.open@example.lk",
    photographerName: "Kavindu Perera",
    affiliation: "Colombo Astronomical Enthusiasts",
    district: "Nuwara Eliya",
    track: "OPEN",
    category: "DEEP_SKY",
    subjectTag: "Deep Sky",
    title: "Orion Molecular Cloud Complex (M42)",
    description:
      "Tracked broadband capture of the Great Orion Nebula and Running Man Nebula under Bortle 4 central highland skies.",
    captureDate: "2026-02-14",
    captureLocation: "Pattipola, Nuwara Eliya",
    isMobileCapture: false,
    astroprocessorOptIn: true,
    imageUrl: "/gallery/orion-nebula.jpg",
    rawFileName: "M42_Light_001_Unedited.CR3",
    masterFileName: "M42_Stacked_Master_32bit.tiff",
    cameraModel: "Canon EOS Ra",
    opticsModel: "William Optics Zenithstar 73",
    focalLengthMm: "430 mm",
    mountTracker: "Sky-Watcher Star Adventurer GTi",
    iso: "ISO 800",
    shutterExposure: "90 x 120s (3h 00m)",
    apertureF: "f/5.9",
    processingSoftware: "Siril, Seti Astro Suite, Photoshop",
    processingNotes:
      "Calibrated with 30 darks, 40 flats, and 50 bias frames. Background extraction and gentle hyperbolic stretch.",
    status: "SHORTLISTED",
    votes: 142,
    awardLabel: "Deep Sky Imaging Winner (Preview)",
    awardPlacement: "WINNER",
  },
  {
    id: "sub-02",
    entryCode: "LUM26-OPN-NGT-002",
    competitorEmail: "demo.nightscape@example.lk",
    photographerName: "Dinithi Senanayake",
    affiliation: "University of Peradeniya",
    district: "Nuwara Eliya",
    track: "OPEN",
    category: "NIGHTSCAPES",
    subjectTag: "Nightscapes",
    title: "Galactic Core Above Horton Plains",
    description:
      "Untracked wide-field Milky Way rise over the misty patana grasslands before dawn.",
    captureDate: "2026-05-18",
    captureLocation: "Horton Plains, Nuwara Eliya",
    isMobileCapture: false,
    astroprocessorOptIn: false,
    imageUrl: "/gallery/horton-milkyway.jpg",
    rawFileName: "DSC_4821_Original.NEF",
    cameraModel: "Nikon Z6 II",
    opticsModel: "Nikkor Z 14-24mm f/2.8 S",
    focalLengthMm: "14 mm",
    mountTracker: "Untracked Carbon Tripod",
    iso: "ISO 3200",
    shutterExposure: "12 x 15s (Sky) + 1 x 60s (Foreground)",
    apertureF: "f/2.8",
    processingSoftware: "Sequator, Lightroom Classic",
    processingNotes:
      "Noise reduction via multi-frame sky stacking and careful white-balance alignment.",
    status: "SHORTLISTED",
    votes: 189,
    awardLabel: "Nightscapes Winner (Preview)",
    awardPlacement: "WINNER",
  },
  {
    id: "sub-03",
    entryCode: "LUM26-OPN-SOL-003",
    competitorEmail: "demo.solar@example.lk",
    photographerName: "Ravindu Wickramasinghe",
    affiliation: "Galle Sky Watchers",
    district: "Galle",
    track: "OPEN",
    category: "SOLAR_SYSTEM",
    subjectTag: "Solar System",
    title: "Waning Gibbous Terminator Relief",
    description:
      "High-magnification lunar mosaic resolving crater walls and ejecta rays along the lunar terminator.",
    captureDate: "2026-08-03",
    captureLocation: "Unawatuna, Galle",
    isMobileCapture: false,
    astroprocessorOptIn: true,
    imageUrl: "/gallery/lunar-terminator.jpg",
    rawFileName: "Moon_SER_Reference_Frame.DNG",
    masterFileName: "Moon_AS4_Stacked_16bit.tiff",
    cameraModel: "ZWO ASI585MC",
    opticsModel: "Celestron NexStar 8SE",
    focalLengthMm: "2032 mm",
    mountTracker: "Alt-Az GoTo Mount",
    iso: "Gain 110",
    shutterExposure: "Best 15% of 4,000 frames (4ms)",
    apertureF: "f/10",
    processingSoftware: "AutoStakkert!4, RegiStax 6",
    processingNotes:
      "2-panel mosaic sharpened with gentle wavelets to preserve natural lunar albedo.",
    status: "APPROVED",
    votes: 96,
  },
  {
    id: "sub-04",
    entryCode: "LUM26-OPN-PAS-004",
    competitorEmail: "demo.people@example.lk",
    photographerName: "Tharindu Bandara",
    affiliation: "Kandy Astronomy Circle",
    district: "Matale",
    track: "OPEN",
    category: "PEOPLE_AND_SPACE",
    subjectTag: "People & Space",
    title: "Orbital Station Over Riverston",
    description:
      "A 25-second exposure capturing an amateur observer aligned with a bright International Space Station pass.",
    captureDate: "2026-07-22",
    captureLocation: "Riverston Ridge, Matale",
    isMobileCapture: false,
    astroprocessorOptIn: false,
    imageUrl: "/gallery/people-and-space.jpg",
    rawFileName: "IMG_9044_ISS.ARW",
    cameraModel: "Sony A7 III",
    opticsModel: "Sigma 24mm f/1.4 DG HSM",
    focalLengthMm: "24 mm",
    mountTracker: "Fixed Tripod",
    iso: "ISO 1600",
    shutterExposure: "25s single exposure",
    apertureF: "f/2.0",
    processingSoftware: "Lightroom Classic",
    processingNotes:
      "Single-frame raw development with highlight recovery and natural shadow contrast.",
    status: "APPROVED",
    votes: 118,
  },
  {
    id: "sub-05",
    entryCode: "LUM26-YNG-GEN-005",
    competitorEmail: "demo.young@example.lk",
    photographerName: "Sithumi Fernando",
    affiliation: "Visakha Vidyalaya Astronomy Society",
    district: "Hambantota",
    track: "YOUNG",
    category: "YOUNG_GENERAL",
    subjectTag: "Mobile Astrophotography",
    title: "Southern Horizon from Tangalle",
    description:
      "Captured strictly on a smartphone mounted on a travel tripod during a school observational camp.",
    captureDate: "2026-09-12",
    captureLocation: "Tangalle Coast, Hambantota",
    isMobileCapture: true,
    astroprocessorOptIn: false,
    imageUrl: "/gallery/mobile-nightscape.jpg",
    rawFileName: "PXL_20260912_Original.DNG",
    cameraModel: "Google Pixel 8 Pro",
    opticsModel: "24mm Smartphone Main Sensor",
    focalLengthMm: "6.9 mm",
    mountTracker: "Mini Phone Tripod",
    iso: "ISO 1600",
    shutterExposure: "16 x 12s (DNG sequence)",
    apertureF: "f/1.7",
    processingSoftware: "Snapseed, Lightroom Mobile",
    processingNotes:
      "Minor white balance correction from original smartphone DNG file.",
    status: "SHORTLISTED",
    votes: 164,
    awardLabel: "Young Astrophotographer Winner (Preview)",
    awardPlacement: "CHAMPION",
  },
  {
    id: "sub-06",
    entryCode: "LUM26-YNG-GEN-006",
    competitorEmail: "demo.young2@example.lk",
    photographerName: "Nethula Jayasinghe",
    affiliation: "Royal College Astronomical Society",
    district: "Anuradhapura",
    track: "YOUNG",
    category: "YOUNG_GENERAL",
    subjectTag: "Deep Sky",
    title: "Carina Emission Filaments",
    description:
      "Southern sky deep-sky integration taken from Mihintale dark-sky outskirts with a kit telephoto lens.",
    captureDate: "2026-04-09",
    captureLocation: "Mihintale, Anuradhapura",
    isMobileCapture: false,
    astroprocessorOptIn: true,
    imageUrl: "/gallery/carina-nebula.jpg",
    rawFileName: "Carina_Ref_001.CR2",
    masterFileName: "Carina_DSS_Stack.tiff",
    cameraModel: "Canon EOS 200D II",
    opticsModel: "Samyang 135mm f/2.0",
    focalLengthMm: "135 mm",
    mountTracker: "iOptron SkyTracker Pro",
    iso: "ISO 1600",
    shutterExposure: "65 x 60s (1h 05m)",
    apertureF: "f/2.8",
    processingSoftware: "DeepSkyStacker, Siril",
    processingNotes:
      "Stacked with calibration frames; photometric color calibration and gentle star reduction.",
    status: "APPROVED",
    votes: 84,
  },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "ann-1",
    title: "Submissions Open Until December 28, 2026",
    body: "Submit original astrophotographs captured between January 1 and December 28, 2026. Every entry requires both a final processed image and an unedited RAW or original camera file.",
    tag: "SUBMISSIONS",
    isPinned: true,
    ctaLabel: "Submit Photograph",
    ctaHref: "/submit",
    publishedAt: "2026-12-02",
  },
  {
    id: "ann-2",
    title: "Module 2B & Module 3 Webinar Schedule Confirmed",
    body: "Join Deep-Sky & Solar System Imaging on December 13 and Post-Processing & Data Reduction on December 20 via Zoom. Add sessions directly from the Overview page.",
    tag: "WEBINARS",
    isPinned: false,
    ctaLabel: "View Webinars",
    ctaHref: "/overview#webinars",
    publishedAt: "2026-12-06",
  },
  {
    id: "ann-3",
    title: "Join the Official Lumina '26 WhatsApp Community",
    body: "Receive Zoom links, deadline reminders, and connect with young and amateur astrophotographers across Sri Lanka.",
    tag: "COMMUNITY",
    isPinned: false,
    ctaLabel: "Open Community",
    ctaHref: "https://chat.whatsapp.com/placeholder-lumina26",
    publishedAt: "2026-12-01",
  },
];

export const INITIAL_WEBINARS: WebinarItem[] = [
  {
    id: "mod-1",
    moduleCode: "Module 1",
    title: "Foundations of Astrophotography",
    description:
      "Equipment selection across DSLR, mirrorless, smartphone, and telescopes, tripod setup, exposure dynamics, and precise manual focusing.",
    scheduledStart: "2026-12-01T19:00:00+05:30",
    scheduledEnd: "2026-12-01T20:30:00+05:30",
    dateLabel: "December 1, 2026",
    timeLabel: "19:00 – 20:30 IST",
    status: "RECORDED",
    zoomUrl: "https://zoom.us/j/placeholder-mod1",
    youtubeReplayUrl: "https://www.youtube.com/@SEDSSriLanka",
    speakerNames: ["Gayana Gunasekara"],
  },
  {
    id: "mod-2a",
    moduleCode: "Module 2A",
    title: "Mobile Astrophotography Focus",
    description:
      "Capturing Milky Way cores, constellations, and lunar scenes using smartphone Pro/RAW modes, stability mounts, and exposure timing.",
    scheduledStart: "2026-12-06T19:00:00+05:30",
    scheduledEnd: "2026-12-06T20:30:00+05:30",
    dateLabel: "December 6, 2026",
    timeLabel: "19:00 – 20:30 IST",
    status: "RECORDED",
    zoomUrl: "https://zoom.us/j/placeholder-mod2a",
    youtubeReplayUrl: "https://www.youtube.com/@SEDSSriLanka",
    speakerNames: ["Gayana Gunasekara"],
  },
  {
    id: "mod-2b",
    moduleCode: "Module 2B",
    title: "Deep-Sky & Solar System Imaging",
    description:
      "Planetary lucky imaging, tracking mounts, polar alignment, and exposure calibration for nebulae, galaxies, the Moon, and solar filters.",
    scheduledStart: "2026-12-13T19:00:00+05:30",
    scheduledEnd: "2026-12-13T20:30:00+05:30",
    dateLabel: "December 13, 2026",
    timeLabel: "19:00 – 20:30 IST",
    status: "UPCOMING",
    zoomUrl: "https://zoom.us/j/placeholder-mod2b",
    youtubeReplayUrl: "",
    speakerNames: ["Thamara Dasantha"],
  },
  {
    id: "mod-3",
    moduleCode: "Module 3",
    title: "Post-Processing & Data Reduction",
    description:
      "Calibration and stacking algorithms (light, dark, flat, bias frames), noise reduction, color calibration, stretch techniques, and processing ethics.",
    scheduledStart: "2026-12-20T19:00:00+05:30",
    scheduledEnd: "2026-12-20T20:30:00+05:30",
    dateLabel: "December 20, 2026",
    timeLabel: "19:00 – 20:30 IST",
    status: "UPCOMING",
    zoomUrl: "https://zoom.us/j/placeholder-mod3",
    youtubeReplayUrl: "",
    speakerNames: ["Seti Astro"],
  },
];

export const INITIAL_SPEAKERS: SpeakerItem[] = [
  {
    id: "spk-seti",
    name: "Seti Astro",
    roleTitle: "Astrophotography Software Developer & Deep-Sky Imager",
    affiliation: "Seti Astro Suite",
    country: "International",
    bio: "Developer of modern astrophotography calibration and stretching tools, teaching faithful deep-sky data reduction and color calibration.",
    topics: ["Data Reduction", "Color Calibration", "Processing Ethics"],
  },
  {
    id: "spk-thamara",
    name: "Thamara Dasantha",
    roleTitle: "Deep-Sky & Planetary Astrophotographer",
    affiliation: "SEDS Sri Lanka Resource Panel",
    country: "Sri Lanka",
    bio: "Guides Sri Lankan observers through equatorial tracking, polar alignment, and planetary/deep-sky optical acquisition.",
    topics: ["Deep-Sky Imaging", "Tracking Mounts", "Solar System"],
  },
  {
    id: "spk-gayana",
    name: "Gayana Gunasekara",
    roleTitle: "Nightscape & Mobile Astrophotographer",
    affiliation: "SEDS Sri Lanka Resource Panel",
    country: "Sri Lanka",
    bio: "Mentors school and emerging photographers on foundational exposure settings, landscape composition, and smartphone night-sky imaging.",
    topics: ["Foundations", "Mobile Astro", "Nightscapes"],
  },
  {
    id: "spk-guest",
    name: "Additional Guest Resource Speaker",
    roleTitle: "International Astronomy Mentor (To Be Announced)",
    affiliation: "Global Partner Network",
    country: "International",
    bio: "Placeholder profile for upcoming international guest speaker confirmations ahead of the December webinar schedule.",
    topics: ["Astrophotography", "Mentorship"],
    isPlaceholder: true,
  },
];
