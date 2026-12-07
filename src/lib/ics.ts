export interface IcsEventInput {
  id: string;
  title: string;
  description: string;
  startIso: string;
  endIso: string;
  location?: string;
}

function toUtcBasic(iso: string): string {
  const date = new Date(iso);
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function buildWebinarIcs(event: IcsEventInput): string {
  const nowStamp = toUtcBasic(new Date().toISOString());
  const dtStart = toUtcBasic(event.startIso);
  const dtEnd = toUtcBasic(event.endIso);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SEDS Juniors Sri Lanka//Lumina 26//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:lumina26-${event.id}@sedsjuniors.lk`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`Lumina '26 Webinar: ${event.title}`)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(event.location || "Zoom Virtual Session (SEDS Juniors Sri Lanka)")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
