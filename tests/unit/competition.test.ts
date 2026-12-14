import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  getCompetitionPhase,
  getMilestoneStatus,
} from "../../src/lib/competition/phase";
import {
  isEligibleForYoungTrack,
  isValidGoogleDriveUrl,
  isValidSriLankanNic,
  meetsFullHdResolution,
  signupAccountSchema,
  step1CompetitorSchema,
  step2EntrySchema,
  step3TelemetrySchema,
} from "../../src/lib/competition/validation";
import {
  isUuid,
  safeExternalUrl,
  sanitizeRedirectPath,
} from "../../src/lib/env";
import {
  GENERIC_CONTACT_ERROR,
  toUserErrorMessage,
} from "../../src/lib/userErrors";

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

    const youngNoAffiliation = step1CompetitorSchema.safeParse({
      fullName: "Young Stargazer",
      dateOfBirth: "2010-05-15",
      affiliation: "",
      whatsappPhone: "+94 77 123 4567",
      email: "young@example.com",
      district: "Kandy",
      track: "YOUNG",
    });
    expect(youngNoAffiliation.success).toBe(true);
  });

  it("requires valid Sri Lankan NIC for Open track and validates signup details", () => {
    expect(isValidSriLankanNic("991234567V")).toBe(true);
    expect(isValidSriLankanNic("200012345678")).toBe(true);
    expect(isValidSriLankanNic("12345")).toBe(false);

    const openMissingNic = step1CompetitorSchema.safeParse({
      fullName: "Open Competitor",
      dateOfBirth: "1998-04-10",
      affiliation: "",
      whatsappPhone: "0771234567",
      email: "open@example.com",
      district: "Colombo",
      nicNumber: "",
      track: "OPEN",
    });
    expect(openMissingNic.success).toBe(false);

    const openValidNic = step1CompetitorSchema.safeParse({
      fullName: "Open Competitor",
      dateOfBirth: "1998-04-10",
      affiliation: "",
      whatsappPhone: "0771234567",
      email: "open@example.com",
      district: "Colombo",
      nicNumber: "199810001234",
      track: "OPEN",
    });
    expect(openValidNic.success).toBe(true);

    const validSignup = signupAccountSchema.safeParse({
      fullName: "Achini Perera",
      dateOfBirth: "2010-03-20",
      email: "achini@example.com",
      whatsappPhone: "+94 71 234 5678",
      affiliation: "",
      district: "Galle",
      track: "YOUNG",
      password: "password123",
      confirmPassword: "password123",
    });
    expect(validSignup.success).toBe(true);

    const over18YoungSignup = signupAccountSchema.safeParse({
      fullName: "Kasun Silva",
      dateOfBirth: "2000-01-10",
      email: "kasun@example.com",
      whatsappPhone: "+94 71 234 5678",
      affiliation: "",
      district: "Colombo",
      track: "YOUNG",
      password: "password123",
      confirmPassword: "password123",
    });
    expect(over18YoungSignup.success).toBe(false);
  });

  it("enforces Jan 1 – Dec 31, 2026 capture window, date ranges, and sky conditions", () => {
    const tooEarly = step2EntrySchema.safeParse({
      title: "Winter Orion",
      category: "DEEP_SKY",
      captureDate: "2025-12-31",
      captureLocation: "Pattipola",
      skyConditions: "Bortle 3, clear sky",
      description: "Tracked deep-sky exposure of the Orion Nebula.",
    });
    expect(tooEarly.success).toBe(false);

    const tooLate = step2EntrySchema.safeParse({
      title: "New Year Moon",
      category: "SOLAR_SYSTEM",
      captureDate: "2027-01-01",
      captureLocation: "Galle",
      skyConditions: "Bortle 5, steady seeing",
      description: "Lunar terminator mosaic from coastal Sri Lanka.",
    });
    expect(tooLate.success).toBe(false);

    const validRange = step2EntrySchema.safeParse({
      title: "Horton Milky Way",
      category: "NIGHTSCAPES",
      captureDate: "2026-12-29",
      captureEndDate: "2026-12-31",
      captureLocation: "Horton Plains",
      skyConditions: "Bortle 3, clear transparency, no moon",
      description: "Wide-field Milky Way rise over the central highlands.",
    });
    expect(validRange.success).toBe(true);
  });

  it("validates 4 MB JPEG, Full HD resolution, Google Drive proof, flexible equipment & optional processing", () => {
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
      otherEquipment: "Zenithstar 73, Star Adventurer GTi",
      acquisitionSettings: "430mm, f/5.9, ISO 800, 90 × 120s (3h total)",
      specialMethods: "Image stacking: 90 lights, 20 darks, 25 flats",
      processingSoftware: "",
      processingNotes: "",
    });
    expect(ok.success).toBe(true);

    const tooLargePng = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.png",
      processedFileSize: 5_000_000,
      imageWidth: 1920,
      imageHeight: 1080,
      rawDriveUrl: "https://drive.google.com/drive/folders/1AbCdEfGhIj",
      cameraModel: "Canon EOS Ra",
      acquisitionSettings: "120s ISO 800",
    });
    expect(tooLargePng.success).toBe(false);

    const lowRes = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.jpg",
      processedFileSize: 1_500_000,
      imageWidth: 1280,
      imageHeight: 720,
      rawDriveUrl: "https://drive.google.com/drive/folders/1AbCdEfGhIj",
      cameraModel: "Canon EOS Ra",
      acquisitionSettings: "120s ISO 800",
    });
    expect(lowRes.success).toBe(false);
  });
});

describe("Security & URL Helpers", () => {
  it("prevents open redirects in sanitizeRedirectPath", () => {
    expect(sanitizeRedirectPath("/submit")).toBe("/submit");
    expect(sanitizeRedirectPath("/submit?edit=123")).toBe("/submit?edit=123");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/submit");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/submit");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/submit");
    expect(sanitizeRedirectPath(null)).toBe("/submit");
  });

  it("blocks non-HTTP(S) schemes in safeExternalUrl", () => {
    expect(safeExternalUrl("https://drive.google.com/drive/folders/abc")).toBe(
      "https://drive.google.com/drive/folders/abc"
    );
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeExternalUrl("not a url")).toBeNull();
  });

  it("validates UUID strings", () => {
    expect(isUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("")).toBe(false);
  });

  it("hides raw server/database errors from end users while preserving rule messages", () => {
    expect(
      toUserErrorMessage(new Error("new row violates row-level security policy"))
    ).toBe(GENERIC_CONTACT_ERROR);
    expect(
      toUserErrorMessage(new Error("relation \"public.submissions\" does not exist"))
    ).toBe(GENERIC_CONTACT_ERROR);
    expect(
      toUserErrorMessage(
        new Error("Young Competition limit reached (maximum 5 entries per competitor).")
      )
    ).toBe("Young Competition limit reached (maximum 5 entries per competitor).");
  });
});
