import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  getCompetitionPhase,
  getMilestoneStatus,
} from "../../src/lib/competition/phase";
import {
  isEligibleForYoungTrack,
  isValidGoogleDriveUrl,
  meetsFullHdResolution,
  step1CompetitorSchema,
  step2EntrySchema,
  step3TelemetrySchema,
} from "../../src/lib/competition/validation";
import { buildWebinarIcs } from "../../src/lib/ics";

describe("Lumina '26 Site Modes (Asia/Colombo)", () => {
  it("resolves PRE_SUBMISSION on Dec 13, 2026 before Dec 14 opening", () => {
    const info = getCompetitionPhase(new Date("2026-12-13T12:00:00+05:30"));
    expect(info.phase).toBe("PRE_SUBMISSION");
    expect(info.submissionsAccepting).toBe(false);
  });

  it("resolves SUBMISSIONS_OPEN on Dec 15, 2026", () => {
    const info = getCompetitionPhase(new Date("2026-12-15T12:00:00+05:30"));
    expect(info.phase).toBe("SUBMISSIONS_OPEN");
    expect(info.submissionsAccepting).toBe(true);
    expect(info.isUrgent).toBe(false);
  });

  it("resolves urgent SUBMISSIONS_OPEN between Dec 27 and Dec 31, 2026", () => {
    const info = getCompetitionPhase(new Date("2026-12-29T10:00:00+05:30"));
    expect(info.phase).toBe("SUBMISSIONS_OPEN");
    expect(info.isUrgent).toBe(true);
    expect(info.submissionsAccepting).toBe(true);
  });

  it("resolves SUBMISSIONS_CLOSED on Jan 6, 2027", () => {
    const info = getCompetitionPhase(new Date("2027-01-06T10:00:00+05:30"));
    expect(info.phase).toBe("SUBMISSIONS_CLOSED");
    expect(info.submissionsAccepting).toBe(false);
    expect(info.isArchive).toBe(false);
  });

  it("resolves ARCHIVE mode cleanly", () => {
    const info = getCompetitionPhase(
      new Date("2026-12-15T12:00:00+05:30"),
      "ARCHIVE"
    );
    expect(info.phase).toBe("ARCHIVE");
    expect(info.submissionsAccepting).toBe(false);
    expect(info.isArchive).toBe(true);
  });

  it("supports admin site mode override", () => {
    const info = getCompetitionPhase(
      new Date("2026-12-13T12:00:00+05:30"),
      "SUBMISSIONS_OPEN"
    );
    expect(info.phase).toBe("SUBMISSIONS_OPEN");
    expect(info.submissionsAccepting).toBe(true);
  });

  it("formats DD:HH:MM:SS countdown accurately", () => {
    const formatted = formatCountdown(
      "2026-12-15T01:02:03+05:30",
      new Date("2026-12-14T00:00:00+05:30")
    );
    expect(formatted).toBe("01:01:02:03");
  });

  it("computes milestone status cleanly", () => {
    expect(
      getMilestoneStatus(
        "2026-12-14",
        "2026-12-31",
        new Date("2026-12-20T12:00:00+05:30")
      )
    ).toBe("ACTIVE");
  });
});

describe("Lumina '26 Official Rules Validation", () => {
  it("enforces age 18 & below as of Dec 31, 2026", () => {
    expect(isEligibleForYoungTrack("2008-01-01")).toBe(true);
    expect(isEligibleForYoungTrack("2007-12-31")).toBe(false);

    const rejected = step1CompetitorSchema.safeParse({
      fullName: "Test Competitor",
      dateOfBirth: "2007-12-31",
      affiliation: "Colombo Astro",
      whatsappPhone: "+94771234567",
      email: "test@example.com",
      district: "Colombo",
      track: "YOUNG",
    });
    expect(rejected.success).toBe(false);
  });

  it("enforces Jan 1 – Dec 31, 2026 capture window and sky conditions", () => {
    const tooEarly = step2EntrySchema.safeParse({
      title: "Winter Orion",
      category: "DEEP_SKY",
      captureDate: "2025-12-31",
      captureLocation: "Pattipola",
      skyConditions: "Bortle 3, clear sky",
      mostPopularOptIn: true,
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "Tracked deep-sky exposure of the Orion Nebula.",
    });
    expect(tooEarly.success).toBe(false);

    const tooLate = step2EntrySchema.safeParse({
      title: "New Year Moon",
      category: "SOLAR_SYSTEM",
      captureDate: "2027-01-01",
      captureLocation: "Galle",
      skyConditions: "Bortle 5, steady seeing",
      mostPopularOptIn: false,
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "Lunar terminator mosaic from coastal Sri Lanka.",
    });
    expect(tooLate.success).toBe(false);

    const validDec31 = step2EntrySchema.safeParse({
      title: "Horton Milky Way",
      category: "NIGHTSCAPES",
      captureDate: "2026-12-31",
      captureLocation: "Horton Plains",
      skyConditions: "Bortle 3, clear transparency, no moon",
      mostPopularOptIn: true,
      isMobileCapture: false,
      astroprocessorOptIn: true,
      description: "Wide-field Milky Way rise over the central highlands.",
    });
    expect(validDec31.success).toBe(true);
  });

  it("validates 4 MB JPEG, Full HD resolution, Google Drive proof, and stacking counts", () => {
    expect(meetsFullHdResolution(1920, 1080)).toBe(true);
    expect(meetsFullHdResolution(1080, 1920)).toBe(true);
    expect(meetsFullHdResolution(1280, 720)).toBe(false);
    expect(
      isValidGoogleDriveUrl("https://drive.google.com/drive/folders/abc123")
    ).toBe(true);
    expect(isValidGoogleDriveUrl("https://example.com/raw.zip")).toBe(false);

    const ok = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.jpg",
      processedFileSize: 3_200_000,
      imageWidth: 3840,
      imageHeight: 2160,
      rawDriveUrl: "https://drive.google.com/drive/folders/1AbCdEfGhIj",
      cameraModel: "Canon EOS Ra",
      opticsModel: "Zenithstar 73",
      focalLengthMm: "430 mm",
      iso: "ISO 800",
      apertureF: "f/5.9",
      shutterExposure: "120s",
      totalIntegrationTime: "3h 00m",
      isStacked: true,
      lightsCount: "90",
      darksCount: "20",
      biasesCount: "30",
      flatsCount: "25",
      processingSoftware: "Siril, Photoshop",
      processingNotes:
        "Calibrated with darks, flats, and biases in Siril, background extraction, PCC, generalized hyperbolic stretch.",
    });
    expect(ok.success).toBe(true);

    const tooLargePng = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.png",
      processedFileSize: 5_000_000,
      imageWidth: 1920,
      imageHeight: 1080,
      rawDriveUrl: "https://drive.google.com/drive/folders/1AbCdEfGhIj",
      cameraModel: "Canon EOS Ra",
      opticsModel: "Zenithstar 73",
      focalLengthMm: "430 mm",
      iso: "ISO 800",
      apertureF: "f/5.9",
      shutterExposure: "120s",
      totalIntegrationTime: "3h 00m",
      isStacked: false,
      processingSoftware: "Siril",
      processingNotes: "Basic calibration and stretching in Siril.",
    });
    expect(tooLargePng.success).toBe(false);

    const lowRes = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.jpg",
      processedFileSize: 1_500_000,
      imageWidth: 1280,
      imageHeight: 720,
      rawDriveUrl: "https://drive.google.com/drive/folders/1AbCdEfGhIj",
      cameraModel: "Canon EOS Ra",
      opticsModel: "Zenithstar 73",
      focalLengthMm: "430 mm",
      iso: "ISO 800",
      apertureF: "f/5.9",
      shutterExposure: "120s",
      totalIntegrationTime: "120s",
      isStacked: false,
      processingSoftware: "Siril",
      processingNotes: "Basic calibration and stretching in Siril.",
    });
    expect(lowRes.success).toBe(false);
  });
});

describe("ICS Calendar Generator", () => {
  it("generates valid RFC 5545 VCALENDAR output", () => {
    const ics = buildWebinarIcs({
      id: "mod-3",
      title: "Post-Processing & Data Reduction",
      description: "Stacking and color calibration.",
      startIso: "2026-12-20T19:00:00+05:30",
      endIso: "2026-12-20T20:30:00+05:30",
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261220T133000Z");
    expect(ics).toContain("END:VCALENDAR");
  });
});
