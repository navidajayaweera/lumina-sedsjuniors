import { OFFICIAL_EMAIL } from "./competition/constants";

export const GENERIC_CONTACT_ERROR = `Something went wrong. Please try again later or contact the team at ${OFFICIAL_EMAIL}.`;

const SAFE_USER_ERROR_PREFIXES = [
  "Please sign in",
  "Submissions are currently closed",
  "Submissions are locked",
  "Competitor exceeds the Young Competition age limit",
  "Competitor is already locked",
  "Young Competition limit reached",
  "Young Competition entries must",
  "Young Competition is strictly",
  "Open Competition entries must",
  "Open Competition category limit reached",
  "Competition track cannot be changed",
  "Withdrawn submissions cannot be edited",
  "Disqualified submissions cannot be edited",
];

/**
 * Converts raw Supabase/Postgres/network errors into safe, user-friendly
 * notifications so internal server or database details are never exposed to users.
 */
export function toUserErrorMessage(
  err: unknown,
  fallback = GENERIC_CONTACT_ERROR
): string {
  const raw =
    typeof err === "string"
      ? err
      : err && typeof err === "object" && "message" in err && typeof err.message === "string"
        ? err.message
        : "";

  const trimmed = raw.trim();
  if (
    trimmed &&
    SAFE_USER_ERROR_PREFIXES.some((prefix) => trimmed.startsWith(prefix))
  ) {
    return trimmed;
  }

  return fallback;
}
