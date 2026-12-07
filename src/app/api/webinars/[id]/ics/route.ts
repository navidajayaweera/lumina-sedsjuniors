import { NextResponse } from "next/server";
import { buildWebinarIcs } from "@/lib/ics";
import { INITIAL_WEBINARS } from "@/lib/data/mockData";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const webinar = INITIAL_WEBINARS.find((w) => w.id === id);

  if (!webinar) {
    return NextResponse.json({ error: "Webinar not found" }, { status: 404 });
  }

  const ics = buildWebinarIcs({
    id: webinar.id,
    title: `${webinar.moduleCode}: ${webinar.title}`,
    description: webinar.description,
    startIso: webinar.scheduledStart,
    endIso: webinar.scheduledEnd,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="lumina26-${webinar.id}.ics"`,
    },
  });
}
