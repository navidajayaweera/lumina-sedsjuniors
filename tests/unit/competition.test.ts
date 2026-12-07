import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  getCompetitionPhase,
  getMilestoneStatus,
} from "../../src/lib/competition/phase";
import {
  isEligibleForYoungTrack,
  step1CompetitorSchema,
  step2EntrySchema,
  step3TelemetrySchema,
} from "../../src/lib/competition/validation";
import { buildWebinarIcs } from "../../src/lib/ics";

describe("Lumina '26 Phase State Machine (Asia/Colombo)", () => {
  it("resolves SUBMISSIONS_OPEN on Dec 7, 2026", () => {
    const info = getCompetitionPhase(new Date("2026-12-07T12:00:00+05:30"));
    expect(info.phase).toBe("SUBMISSIONS_OPEN");
    expect(info.submissionsAccepting).toBe(true);
    expect(info.isUrgent).toBe(false);
  });

  it("resolves CLOSING_SOON between Dec 24 and Dec 28, 2026", () => {
    const info = getCompetitionPhase(new Date("2026-12-25T10:00:00+05:30"));
    expect(info.phase).toBe("CLOSING_SOON");
    expect(info.isUrgent).toBe(true);
    expect(info.submissionsAccepting).toBe(true);
  });

  it("resolves VOTING_AND_JUDGING on Dec 30, 2026", () => {
    const info = getCompetitionPhase(new Date("2026-12-30T10:00:00+05:30"));
    expect(info.phase).toBe("VOTING_AND_JUDGING");
    expect(info.submissionsAccepting).toBe(false);
    expect(info.votingActive).toBe(true);
  });

  it("formats DD:HH:MM:SS countdown accurately", () => {
    const formatted = formatCountdown(
      "2026-12-10T01:02:03+05:30",
      new Date("2026-12-09T00:00:00+05:30")
    );
    expect(formatted).toBe("01:01:02:03");
  });

  it("computes milestone status cleanly", () => {
    expect(
      getMilestoneStatus(
        "2026-12-02",
        "2026-12-28",
        new Date("2026-12-07T12:00:00+05:30")
      )
    ).toBe("ACTIVE");
  });
});

describe("Lumina '26 Submission Rules Validation", () => {
  it("enforces age 18 & below cutoff on Dec 28, 2026", () => {
    expect(isEligibleForYoungTrack("2007-12-29")).toBe(true);
    expect(isEligibleForYoungTrack("2007-12-28")).toBe(false);

    const rejected = step1CompetitorSchema.safeParse({
      fullName: "Test Competitor",
      dateOfBirth: "2007-12-28",
      affiliation: "Colombo Astro",
      whatsappPhone: "+94771234567",
      email: "test@example.com",
      district: "Colombo",
      track: "YOUNG",
    });
    expect(rejected.success).toBe(false);
  });

  it("enforces Jan 1 – Dec 28, 2026 capture window", () => {
    const tooEarly = step2EntrySchema.safeParse({
      title: "Winter Orion",
      category: "DEEP_SKY",
      captureDate: "2025-12-31",
      captureLocation: "Pattipola",
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "Tracked deep-sky exposure.",
    });
    expect(tooEarly.success).toBe(false);

    const tooLate = step2EntrySchema.safeParse({
      title: "New Year Moon",
      category: "SOLAR_SYSTEM",
      captureDate: "2026-12-29",
      captureLocation: "Galle",
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "Lunar terminator mosaic.",
    });
    expect(tooLate.success).toBe(false);

    const valid = step2EntrySchema.safeParse({
      title: "Horton Milky Way",
      category: "NIGHTSCAPES",
      captureDate: "2026-06-15",
      captureLocation: "Horton Plains",
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "Wide-field Milky Way rise over the central highlands.",
    });
    expect(valid.success).toBe(true);
  });

  it("validates processed JPEG/PNG and camera RAW formats", () => {
    const ok = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.jpg",
      processedFileSize: 5_000_000,
      rawFileName: "m42_light.CR3",
      rawFileSize: 32_000_000,
      cameraModel: "Canon EOS Ra",
      opticsModel: "Zenithstar 73",
      focalLengthMm: "430 mm",
      iso: "ISO 800",
      shutterExposure: "90 x 120s",
      apertureF: "f/5.9",
      processingSoftware: "Siril, Seti Astro",
    });
    expect(ok.success).toBe(true);

    const badRaw = step3TelemetrySchema.safeParse({
      processedFileName: "m42_final.jpg",
      processedFileSize: 5_000_000,
      rawFileName: "m42_notes.pdf",
      rawFileSize: 500_000,
      cameraModel: "Canon EOS Ra",
      opticsModel: "Zenithstar 73",
      focalLengthMm: "430 mm",
      iso: "ISO 800",
      shutterExposure: "90 x 120s",
      apertureF: "f/5.9",
      processingSoftware: "Siril",
    });
    expect(badRaw.success).toBe(false);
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
