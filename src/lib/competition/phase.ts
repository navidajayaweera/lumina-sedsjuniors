export type SiteMode =
  | "PRE_SUBMISSION"
  | "SUBMISSIONS_OPEN"
  | "SUBMISSIONS_CLOSED"
  | "ARCHIVE";

export type CompetitionPhase = SiteMode;

export interface PhaseInfo {
  phase: SiteMode;
  label: string;
  headline: string;
  countdownTargetIso: string | null;
  countdownLabel: string;
  ctaLabel: string;
  ctaHref: string;
  isUrgent: boolean;
  submissionsAccepting: boolean;
  isArchive: boolean;
}

const DATES = {
  submissionsOpen: "2026-12-14T00:00:00+05:30",
  closingSoonStart: "2026-12-27T00:00:00+05:30",
  submissionsClose: "2026-12-31T23:59:59+05:30",
  archiveStart: "2027-01-22T00:00:00+05:30",
} as const;

export function normalizeSiteMode(value?: string | null): SiteMode | null {
  if (!value) return null;
  switch (value) {
    case "PRE_SUBMISSION":
    case "PRE_LAUNCH":
      return "PRE_SUBMISSION";
    case "SUBMISSIONS_OPEN":
    case "CLOSING_SOON":
      return "SUBMISSIONS_OPEN";
    case "SUBMISSIONS_CLOSED":
    case "VOTING_AND_JUDGING":
    case "RESULTS_AWAITING":
      return "SUBMISSIONS_CLOSED";
    case "ARCHIVE":
    case "ARCHIVED":
    case "RESULTS_PUBLISHED":
      return "ARCHIVE";
    default:
      return null;
  }
}

export function getCompetitionPhase(
  now: Date = new Date(),
  phaseOverride?: string | null
): PhaseInfo {
  const ms = now.getTime();
  const mode = normalizeSiteMode(phaseOverride) ?? resolvePhaseFromTime(ms);

  switch (mode) {
    case "PRE_SUBMISSION":
      return {
        phase: "PRE_SUBMISSION",
        label: "Pre-Submissions",
        headline: "Submissions open December 14, 2026",
        countdownTargetIso: DATES.submissionsOpen,
        countdownLabel: "Submissions Opening in",
        ctaLabel: "Read Rules",
        ctaHref: "/rules",
        isUrgent: false,
        submissionsAccepting: false,
        isArchive: false,
      };
    case "SUBMISSIONS_OPEN": {
      const isUrgent =
        !phaseOverride && ms >= Date.parse(DATES.closingSoonStart);
      return {
        phase: "SUBMISSIONS_OPEN",
        label: "Submissions Open",
        headline: "Submissions open until December 31, 2026 (11:59 PM SLST)",
        countdownTargetIso: DATES.submissionsClose,
        countdownLabel: "Submissions Closing in",
        ctaLabel: "Submit Photograph",
        ctaHref: "/submit",
        isUrgent,
        submissionsAccepting: true,
        isArchive: false,
      };
    }
    case "SUBMISSIONS_CLOSED":
      return {
        phase: "SUBMISSIONS_CLOSED",
        label: "Submissions Closed",
        headline: "Submissions closed — entries are under review",
        countdownTargetIso: null,
        countdownLabel: "Submissions Closed",
        ctaLabel: "Explore Gallery",
        ctaHref: "/gallery",
        isUrgent: false,
        submissionsAccepting: false,
        isArchive: false,
      };
    case "ARCHIVE":
      return {
        phase: "ARCHIVE",
        label: "Website Archive",
        headline: "Lumina '26 Official Exhibition Archive",
        countdownTargetIso: null,
        countdownLabel: "Lumina '26 Archive",
        ctaLabel: "Explore Gallery",
        ctaHref: "/gallery",
        isUrgent: false,
        submissionsAccepting: false,
        isArchive: true,
      };
  }
}

function resolvePhaseFromTime(ms: number): SiteMode {
  if (ms < Date.parse(DATES.submissionsOpen)) return "PRE_SUBMISSION";
  if (ms <= Date.parse(DATES.submissionsClose)) return "SUBMISSIONS_OPEN";
  if (ms < Date.parse(DATES.archiveStart)) return "SUBMISSIONS_CLOSED";
  return "ARCHIVE";
}

export function formatCountdown(
  targetIso: string | null,
  now: Date = new Date()
): string {
  if (!targetIso) return "";
  const diff = Math.max(0, Date.parse(targetIso) - now.getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [days, hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function getMilestoneStatus(
  startDate: string,
  endDate: string,
  now: Date = new Date()
): "COMPLETED" | "ACTIVE" | "UPCOMING" {
  const startMs = Date.parse(`${startDate}T00:00:00+05:30`);
  const endMs = Date.parse(`${endDate}T23:59:59+05:30`);
  const ms = now.getTime();
  if (ms > endMs) return "COMPLETED";
  if (ms >= startMs && ms <= endMs) return "ACTIVE";
  return "UPCOMING";
}
