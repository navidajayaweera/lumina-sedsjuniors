import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
} from "../competition/constants";

export type AppRole = "competitor" | "judge" | "admin";

export interface CompetitorProfile {
  id: string;
  fullName: string;
  dateOfBirth: string;
  affiliation: string;
  whatsappPhone: string;
  email: string;
  district: string;
  lockedTrack: CompetitionTrack | null;
}

export interface GallerySubmission {
  id: string;
  entryCode: string;
  competitorId?: string;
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
  rawStoragePath?: string;
  rawFileName?: string;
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
  awardPlacement?:
    | "CHAMPION"
    | "WINNER"
    | "RUNNER_UP"
    | "SECOND_RUNNER_UP"
    | "SPECIAL";
  createdAt?: string;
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
  scheduledStart: string | null;
  scheduledEnd: string | null;
  status: "UPCOMING" | "LIVE" | "RECORDED";
  zoomUrl: string | null;
  youtubeReplayUrl: string | null;
  speakerNames: string[];
  displayOrder: number;
}

export interface SpeakerItem {
  id: string;
  name: string;
  roleTitle: string;
  affiliation: string;
  country: string;
  bio: string;
  topics: string[];
}

export interface JudgeMark {
  submissionId: string;
  technicalQuality: number;
  processingSkill: number;
  compositionAesthetics: number;
  difficultyExecution: number;
  comments: string;
}
