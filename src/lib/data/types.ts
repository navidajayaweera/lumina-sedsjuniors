import type {
  CompetitionTrack,
  SubmissionCategory,
  SubmissionStatus,
} from "../competition/constants";

export type AppRole = "competitor" | "admin";

export interface CompetitorProfile {
  id: string;
  fullName: string;
  dateOfBirth: string;
  affiliation: string;
  whatsappPhone: string;
  email: string;
  district: string;
  nicNumber?: string;
  lockedTrack: CompetitionTrack | null;
}

export interface GallerySubmission {
  id: string;
  entryCode: string;
  competitorId?: string;
  photographerName: string;
  photographerEmail?: string;
  photographerPhone?: string;
  photographerNic?: string;
  affiliation: string;
  district: string;
  track: CompetitionTrack;
  category: SubmissionCategory;
  subjectTag: string;
  title: string;
  description: string;
  captureDate: string;
  captureDatesExtra?: string;
  captureLocation: string;
  skyConditions: string;
  mostPopularOptIn: boolean;
  isMobileCapture: boolean;
  astroprocessorOptIn: boolean;
  imageUrl: string;
  processedStoragePath?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageFileSize?: number;
  rawDriveUrl?: string;
  cameraModel: string;
  opticsModel: string;
  mountTracker: string;
  mobileSpecs?: string;
  shutterExposure: string;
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
  updatedAt?: string;
}
