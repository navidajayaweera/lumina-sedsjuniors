import { z } from "zod";
import {
  ALLOWED_PROCESSED_EXTENSIONS,
  ALLOWED_RAW_EXTENSIONS,
  CAPTURE_WINDOW,
  MAX_PROCESSED_BYTES,
  MAX_RAW_BYTES,
} from "./constants";

export function isEligibleForYoungTrack(dateOfBirth: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return false;
  return dateOfBirth >= CAPTURE_WINDOW.youngDobCutoff;
}

export function hasAllowedExtension(filename: string, allowed: string[]): boolean {
  const lower = filename.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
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
          "Young Competition is strictly for competitors aged 18 or below on December 28, 2026.",
      });
    }
  });

export const step2EntrySchema = z
  .object({
    title: z.string().trim().min(3, "Enter a photograph title.").max(90),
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
    captureLocation: z
      .string()
      .trim()
      .min(3, "Enter the capture location in Sri Lanka."),
    isMobileCapture: z.boolean().default(false),
    astroprocessorOptIn: z.boolean().default(false),
    description: z
      .string()
      .trim()
      .min(10, "Provide a brief description of your target and capture.")
      .max(600),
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
          "Capture date must fall between January 1, 2026 and December 28, 2026.",
      });
    }
  });

export const step3TelemetrySchema = z.object({
  processedFileName: z
    .string()
    .min(1, "Upload your final processed JPEG or PNG image.")
    .refine(
      (name) => hasAllowedExtension(name, ALLOWED_PROCESSED_EXTENSIONS),
      "Processed image must be a .jpg, .jpeg, or .png file."
    ),
  processedFileSize: z
    .number()
    .positive()
    .max(MAX_PROCESSED_BYTES, "Processed image must be 25 MB or smaller."),
  rawFileName: z
    .string()
    .min(1, "Upload your unedited RAW or original camera file for verification.")
    .refine(
      (name) => hasAllowedExtension(name, ALLOWED_RAW_EXTENSIONS),
      "Verification file must be a camera RAW (.CR2, .NEF, .ARW, .DNG, .TIFF) or untouched original JPG."
    ),
  rawFileSize: z
    .number()
    .positive()
    .max(MAX_RAW_BYTES, "Verification file must be 150 MB or smaller."),
  masterFileName: z.string().optional(),
  cameraModel: z.string().trim().min(2, "Enter your camera or smartphone model."),
  opticsModel: z.string().trim().min(2, "Enter your lens or telescope."),
  focalLengthMm: z.string().trim().min(1, "Enter focal length."),
  mountTracker: z.string().trim().optional(),
  iso: z.string().trim().min(1, "Enter ISO value."),
  shutterExposure: z
    .string()
    .trim()
    .min(1, "Enter shutter speed or total integration."),
  apertureF: z.string().trim().min(1, "Enter aperture (e.g. f/2.8 or Prime)."),
  processingSoftware: z
    .string()
    .trim()
    .min(2, "List calibration and editing software used."),
  processingNotes: z.string().trim().max(400).optional(),
});

export const step4EthicsSchema = z.object({
  ethicsOriginalAck: z.literal(true, {
    errorMap: () => ({
      message: "You must confirm 100% self-captured original data.",
    }),
  }),
  ethicsNoAiAck: z.literal(true, {
    errorMap: () => ({
      message: "You must confirm zero AI generation or composite sky replacement.",
    }),
  }),
  ethicsLicenseAck: z.literal(true, {
    errorMap: () => ({
      message:
        "You must accept the non-exclusive SEDS Juniors exhibition license.",
    }),
  }),
});

export type Step1CompetitorValues = z.infer<typeof step1CompetitorSchema>;
export type Step2EntryValues = z.infer<typeof step2EntrySchema>;
export type Step3TelemetryValues = z.infer<typeof step3TelemetrySchema>;
export type Step4EthicsValues = z.infer<typeof step4EthicsSchema>;
