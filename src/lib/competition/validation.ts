import { z } from "zod";
import {
  ALLOWED_PROCESSED_EXTENSIONS,
  CAPTURE_WINDOW,
  MAX_PROCESSED_BYTES,
  MIN_IMAGE_LONG_EDGE,
  MIN_IMAGE_SHORT_EDGE,
} from "./constants";

export function isEligibleForYoungTrack(dateOfBirth: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return false;
  return dateOfBirth >= CAPTURE_WINDOW.youngDobCutoff;
}

export function hasAllowedExtension(filename: string, allowed: string[]): boolean {
  const lower = filename.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
}

export function isValidGoogleDriveUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "drive.google.com" ||
      host === "docs.google.com" ||
      host.endsWith(".drive.google.com")
    );
  } catch {
    return false;
  }
}

export function meetsFullHdResolution(width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return false;
  }
  const longEdge = Math.max(width, height);
  const shortEdge = Math.min(width, height);
  return longEdge >= MIN_IMAGE_LONG_EDGE && shortEdge >= MIN_IMAGE_SHORT_EDGE;
}

export const step1CompetitorSchema = z
  .object({
    fullName: z.string().trim().min(3, "Enter your full name."),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth."),
    affiliation: z
      .string()
      .trim()
      .min(2, "Enter your school, astronomy society, or affiliation."),
    whatsappPhone: z
      .string()
      .trim()
      .regex(
        /^(\+94|0)?7[0-9]{8}$/,
        "Enter a valid Sri Lankan mobile number (e.g., +94 77 123 4567)."
      ),
    email: z.string().trim().email("Enter a valid email address."),
    district: z.string().min(2, "Select your district."),
    track: z.enum(["YOUNG", "OPEN"]),
  })
  .superRefine((data, ctx) => {
    if (data.track === "YOUNG" && !isEligibleForYoungTrack(data.dateOfBirth)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["track"],
        message:
          "Young Competition is strictly for competitors aged 18 or below as of December 31, 2026.",
      });
    }
  });

export const step2EntrySchema = z
  .object({
    title: z.string().trim().min(3, "Enter a photograph title.").max(120),
    category: z.enum([
      "DEEP_SKY",
      "SOLAR_SYSTEM",
      "NIGHTSCAPES",
      "PEOPLE_AND_SPACE",
      "YOUNG_GENERAL",
    ]),
    subjectTag: z.string().optional(),
    captureDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid capture date."),
    captureDatesExtra: z.string().trim().max(120).optional(),
    captureLocation: z
      .string()
      .trim()
      .min(3, "Enter the shooting location."),
    skyConditions: z
      .string()
      .trim()
      .min(3, "Describe the sky conditions during the session (e.g., Bortle class, transparency, moon phase).")
      .max(240),
    mostPopularOptIn: z.boolean().default(false),
    isMobileCapture: z.boolean().default(false),
    astroprocessorOptIn: z.boolean().default(false),
    description: z
      .string()
      .trim()
      .min(15, "Provide a brief description of the celestial subject (at least 15 characters).")
      .max(1000),
  })
  .superRefine((data, ctx) => {
    if (
      data.captureDate < CAPTURE_WINDOW.start ||
      data.captureDate > CAPTURE_WINDOW.end
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["captureDate"],
        message:
          "Capture date must fall between January 1, 2026 and December 31, 2026.",
      });
    }
  });

export const step3TelemetrySchema = z
  .object({
    processedFileName: z
      .string()
      .min(1, "Upload your final processed JPEG image (.jpg or .jpeg).")
      .refine(
        (name) => hasAllowedExtension(name, ALLOWED_PROCESSED_EXTENSIONS),
        "Processed image must be a .jpg or .jpeg file (sRGB color profile)."
      ),
    processedFileSize: z
      .number()
      .positive("Upload your final processed JPEG image.")
      .max(
        MAX_PROCESSED_BYTES,
        "Final image exceeds the 4 MB maximum file size limit. Compress to high-quality JPEG within 4 MB."
      ),
    imageWidth: z.number().int().nonnegative().default(0),
    imageHeight: z.number().int().nonnegative().default(0),
    rawDriveUrl: z
      .string()
      .trim()
      .min(1, "Provide your Google Drive verification folder link.")
      .refine(
        (url) => isValidGoogleDriveUrl(url),
        "Enter a valid Google Drive URL (drive.google.com or docs.google.com) set to 'Anyone with the link can view'."
      ),
    cameraModel: z
      .string()
      .trim()
      .min(2, "Enter your camera or mobile phone model."),
    opticsModel: z
      .string()
      .trim()
      .min(2, "Enter your optical tube assembly (OTA) or lens."),
    mountTracker: z.string().trim().max(120).optional(),
    guideScope: z.string().trim().max(120).optional(),
    guideCamera: z.string().trim().max(120).optional(),
    mobileSpecs: z.string().trim().max(300).optional(),
    focalLengthMm: z.string().trim().min(1, "Enter focal length."),
    iso: z.string().trim().min(1, "Enter ISO speed or camera gain."),
    apertureF: z.string().trim().min(1, "Enter aperture (e.g., f/2.8 or Prime)."),
    shutterExposure: z
      .string()
      .trim()
      .min(1, "Enter single-frame exposure time (e.g., 120s or 15s)."),
    totalIntegrationTime: z
      .string()
      .trim()
      .min(1, "Enter total integration time (e.g., 2h 30m or 15s single frame)."),
    isStacked: z.boolean().default(false),
    lightsCount: z.string().trim().max(40).optional(),
    darksCount: z.string().trim().max(40).optional(),
    biasesCount: z.string().trim().max(40).optional(),
    flatsCount: z.string().trim().max(40).optional(),
    darkFlatsCount: z.string().trim().max(40).optional(),
    processingSoftware: z
      .string()
      .trim()
      .min(2, "List all pre-processing and post-processing software used."),
    processingNotes: z
      .string()
      .trim()
      .min(
        15,
        "Describe your complete image processing workflow (pre-processing and post-processing steps)."
      )
      .max(2500),
  })
  .superRefine((data, ctx) => {
    if (
      data.imageWidth > 0 &&
      data.imageHeight > 0 &&
      !meetsFullHdResolution(data.imageWidth, data.imageHeight)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["processedFileName"],
        message: `Image resolution (${data.imageWidth} × ${data.imageHeight}) is below the minimum Full HD requirement (1920 × 1080 pixels).`,
      });
    }
    if (data.isStacked && (!data.lightsCount || !data.lightsCount.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lightsCount"],
        message: "Specify the number of light frames used in your stack.",
      });
    }
  });

export const step4EthicsSchema = z.object({
  ethicsOriginalAck: z.literal(true, {
    errorMap: () => ({
      message:
        "You must confirm 100% self-captured original data operated directly by you (no remote/public observatory data).",
    }),
  }),
  ethicsNoAiAck: z.literal(true, {
    errorMap: () => ({
      message:
        "You must confirm zero AI generation/upscaling, zero artificial sky replacement, and no watermarks/borders/text overlays.",
    }),
  }),
  ethicsDriveAck: z.literal(true, {
    errorMap: () => ({
      message:
        "You must confirm your Google Drive link is set to 'Anyone with the link can view' and contains original raw data plus setup photo or workflow screenshots.",
    }),
  }),
  ethicsLicenseAck: z.literal(true, {
    errorMap: () => ({
      message:
        "You must accept the non-exclusive SEDS Juniors exhibition and (if opted in) Most Popular social media voting license.",
    }),
  }),
});

export type Step1CompetitorValues = z.infer<typeof step1CompetitorSchema>;
export type Step2EntryValues = z.infer<typeof step2EntrySchema>;
export type Step3TelemetryValues = z.infer<typeof step3TelemetrySchema>;
export type Step4EthicsValues = z.infer<typeof step4EthicsSchema>;
