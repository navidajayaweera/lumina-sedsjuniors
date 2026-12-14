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

export function normalizeSriLankanPhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, "");
}

export function isValidSriLankanPhone(phone: string): boolean {
  return /^(\+94|0)?7[0-9]{8}$/.test(normalizeSriLankanPhone(phone));
}

export function isValidSriLankanNic(nic: string): boolean {
  const cleaned = nic.trim().toUpperCase().replace(/\s+/g, "");
  return /^(\d{9}[VX]|\d{12})$/.test(cleaned);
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

export const signupAccountSchema = z
  .object({
    fullName: z.string().trim().min(3, "Enter your full name."),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth."),
    email: z.string().trim().email("Enter a valid email address."),
    whatsappPhone: z
      .string()
      .trim()
      .refine(
        isValidSriLankanPhone,
        "Enter a valid Sri Lankan mobile number (e.g., +94 77 123 4567)."
      ),
    affiliation: z.string().trim().max(160).optional().default(""),
    district: z.string().min(2, "Select your district."),
    track: z.enum(["YOUNG", "OPEN"], {
      errorMap: () => ({ message: "Select your competition track." }),
    }),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
    if (data.track === "YOUNG" && !isEligibleForYoungTrack(data.dateOfBirth)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["track"],
        message:
          "Young Competition is strictly for competitors aged 18 or below as of December 31, 2026.",
      });
    }
  });

export const step1CompetitorSchema = z
  .object({
    fullName: z.string().trim().min(3, "Enter your full name."),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth."),
    affiliation: z.string().trim().max(160).optional().default(""),
    whatsappPhone: z
      .string()
      .trim()
      .refine(
        isValidSriLankanPhone,
        "Enter a valid Sri Lankan mobile number (e.g., +94 77 123 4567)."
      ),
    email: z.string().trim().email("Enter a valid email address."),
    district: z.string().min(2, "Select your district."),
    nicNumber: z.string().trim().max(20).optional().default(""),
    track: z.enum(["YOUNG", "OPEN"]),
  })
  .superRefine((data, ctx) => {
    if (data.track === "YOUNG" && !isEligibleForYoungTrack(data.dateOfBirth)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateOfBirth"],
        message:
          "Young Competition is strictly for competitors aged 18 or below as of December 31, 2026.",
      });
    }
    if (data.track === "OPEN") {
      if (!data.nicNumber || !data.nicNumber.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["nicNumber"],
          message: "Enter your Sri Lankan NIC number for Open Competition.",
        });
      } else if (!isValidSriLankanNic(data.nicNumber)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["nicNumber"],
          message:
            "Enter a valid Sri Lankan NIC number (9 digits + V/X or 12 digits).",
        });
      }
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
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a capture date or date range."),
    captureEndDate: z.string().trim().optional().default(""),
    captureLocation: z
      .string()
      .trim()
      .min(3, "Enter the shooting location."),
    skyConditions: z
      .string()
      .trim()
      .min(3, "Describe the sky conditions during the session.")
      .max(240),
    description: z
      .string()
      .trim()
      .min(
        15,
        "Provide a brief description of the celestial subject (at least 15 characters)."
      )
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
    if (data.captureEndDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data.captureEndDate)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["captureDate"],
          message: "Select a valid end date.",
        });
      } else if (
        data.captureEndDate < data.captureDate ||
        data.captureEndDate > CAPTURE_WINDOW.end
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["captureDate"],
          message:
            "Capture date range must fall between January 1, 2026 and December 31, 2026.",
        });
      }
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
      .min(1, "Provide your Google Drive verification link.")
      .refine(
        (url) => isValidGoogleDriveUrl(url),
        "Enter a valid Google Drive URL set to 'Anyone with the link can view'."
      ),
    cameraModel: z
      .string()
      .trim()
      .min(2, "Enter your camera or mobile phone model."),
    otherEquipment: z.string().trim().max(1000).optional().default(""),
    acquisitionSettings: z
      .string()
      .trim()
      .min(2, "Enter your acquisition settings.")
      .max(1200),
    specialMethods: z.string().trim().max(1000).optional().default(""),
    processingSoftware: z.string().trim().max(300).optional().default(""),
    processingNotes: z.string().trim().max(2500).optional().default(""),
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
  });

export const step4EthicsSchema = z.object({
  mostPopularOptIn: z.boolean().default(false),
  isMobileCapture: z.boolean().default(false),
  astroprocessorOptIn: z.boolean().default(false),
  mobileSpecs: z.string().trim().max(300).optional().default(""),
  ethicsOriginalAck: z.literal(true, {
    errorMap: () => ({
      message: "Confirm this photograph is your own original 2026 capture.",
    }),
  }),
  ethicsNoAiAck: z.literal(true, {
    errorMap: () => ({
      message: "Confirm no AI generation, sky replacement, or watermarks.",
    }),
  }),
  ethicsDriveAck: z.literal(true, {
    errorMap: () => ({
      message: "Confirm your Google Drive link is publicly viewable with raw proof.",
    }),
  }),
  ethicsLicenseAck: z.literal(true, {
    errorMap: () => ({
      message: "Accept the SEDS Juniors exhibition and display permission.",
    }),
  }),
});

export type SignupAccountValues = z.infer<typeof signupAccountSchema>;
export type Step1CompetitorValues = z.infer<typeof step1CompetitorSchema>;
export type Step2EntryValues = z.infer<typeof step2EntrySchema>;
export type Step3TelemetryValues = z.infer<typeof step3TelemetrySchema>;
export type Step4EthicsValues = z.infer<typeof step4EthicsSchema>;
