import { NextResponse } from "next/server";
import { buildWebinarIcs } from "@/lib/ics";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  const { data: webinar, error } = await supabase
    .from("webinars")
    .select("id, module_code, title, description, scheduled_start, scheduled_end")
    .eq("id", id)
    .maybeSingle();

  if (error || !webinar || !webinar.scheduled_start || !webinar.scheduled_end) {
    return NextResponse.json(
      { error: "Scheduled webinar not found" },
      { status: 404 }
    );
  }

  const ics = buildWebinarIcs({
    id: webinar.id,
    title: `${webinar.module_code}: ${webinar.title}`,
    description: webinar.description,
    startIso: webinar.scheduled_start,
    endIso: webinar.scheduled_end,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="lumina26-${webinar.module_code.toLowerCase().replace(/\s+/g, "-")}.ics"`,
    },
  });
}
