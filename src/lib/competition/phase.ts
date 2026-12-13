export type CompetitionPhase =
  | "PRE_LAUNCH"
  | "SUBMISSIONS_OPEN"
  | "CLOSING_SOON"
  | "VOTING_AND_JUDGING"
  | "RESULTS_AWAITING"
  | "RESULTS_PUBLISHED"
  | "ARCHIVED";

export interface PhaseInfo {
  phase: CompetitionPhase;
  headline: string;
  countdownTargetIso: string | null;
  countdownLabel: string;
  ctaLabel: string;
  ctaHref: string;
  isUrgent: boolean;
  submissionsAccepting: boolean;
  votingActive: boolean;
  resultsVisible: boolean;
}

const DATES = {
  submissionsOpen: "2026-12-14T00:00:00+05:30",
  closingSoonStart: "2026-12-27T00:00:00+05:30",
  submissionsClose: "2026-12-31T23:59:59+05:30",
  votingOpen: "2027-01-04T00:00:00+05:30",
  votingClose: "2027-01-08T23:59:59+05:30",
  judgingClose: "2027-01-14T23:59:59+05:30",
  resultsPublish: "2027-01-18T18:00:00+05:30",
  ceremonyEnd: "2027-01-21T23:59:59+05:30",
} as const;

export function getCompetitionPhase(
  now: Date = new Date(),
  phaseOverride?: CompetitionPhase | null
): PhaseInfo {
  const ms = now.getTime();
  const phase = phaseOverride ?? resolvePhaseFromTime(ms);

  switch (phase) {
    case "PRE_LAUNCH":
      return {
        phase,
        headline: "Submissions open December 14, 2026",
        countdownTargetIso: DATES.submissionsOpen,
        countdownLabel: "Opens in",
        ctaLabel: "Read Rules",
        ctaHref: "/rules",
        isUrgent: false,
        submissionsAccepting: false,
        votingActive: false,
        resultsVisible: false,
      };
    case "SUBMISSIONS_OPEN":
      return {
        phase,
        headline: "Submissions open until December 31, 2026 (11:59 PM SLST)",
        countdownTargetIso: DATES.submissionsClose,
        countdownLabel: "Closes in",
        ctaLabel: "Submit Entry",
        ctaHref: "/submit",
        isUrgent: false,
        submissionsAccepting: true,
        votingActive: false,
        resultsVisible: false,
      };
    case "CLOSING_SOON":
      return {
        phase,
        headline: "Final submission window closes December 31 at 11:59 PM SLST",
        countdownTargetIso: DATES.submissionsClose,
        countdownLabel: "Closing in",
        ctaLabel: "Submit Now",
        ctaHref: "/submit",
        isUrgent: true,
        submissionsAccepting: true,
        votingActive: false,
        resultsVisible: false,
      };
    case "VOTING_AND_JUDGING":
      return {
        phase,
        headline: "Most Popular public voting open January 4 – 8, 2027",
        countdownTargetIso: DATES.votingClose,
        countdownLabel: "Voting closes",
        ctaLabel: "Explore Gallery",
        ctaHref: "/gallery",
        isUrgent: false,
        submissionsAccepting: false,
        votingActive: true,
        resultsVisible: false,
      };
    case "RESULTS_AWAITING":
      return {
        phase,
        headline: "Judging underway — Official results released January 3rd Week, 2027",
        countdownTargetIso: DATES.resultsPublish,
        countdownLabel: "Results in",
        ctaLabel: "View Finalists",
        ctaHref: "/gallery",
        isUrgent: false,
        submissionsAccepting: false,
        votingActive: false,
        resultsVisible: false,
      };
    case "RESULTS_PUBLISHED":
      return {
        phase,
        headline: "Astrophotographer of the Year Sri Lanka 2026 winners announced",
        countdownTargetIso: null,
        countdownLabel: "",
        ctaLabel: "View Winners",
        ctaHref: "/gallery?mode=winners",
        isUrgent: false,
        submissionsAccepting: false,
        votingActive: false,
        resultsVisible: true,
      };
    case "ARCHIVED":
      return {
        phase,
        headline: "Lumina '26 Official Exhibition Archive",
        countdownTargetIso: null,
        countdownLabel: "",
        ctaLabel: "Explore Gallery",
        ctaHref: "/gallery",
        isUrgent: false,
        submissionsAccepting: false,
        votingActive: false,
        resultsVisible: true,
      };
  }
}

function resolvePhaseFromTime(ms: number): CompetitionPhase {
  if (ms < Date.parse(DATES.submissionsOpen)) return "PRE_LAUNCH";
  if (ms < Date.parse(DATES.closingSoonStart)) return "SUBMISSIONS_OPEN";
  if (ms <= Date.parse(DATES.submissionsClose)) return "CLOSING_SOON";
  if (ms <= Date.parse(DATES.votingClose)) return "VOTING_AND_JUDGING";
  if (ms < Date.parse(DATES.resultsPublish)) return "RESULTS_AWAITING";
  if (ms <= Date.parse(DATES.ceremonyEnd)) return "RESULTS_PUBLISHED";
  return "ARCHIVED";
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
