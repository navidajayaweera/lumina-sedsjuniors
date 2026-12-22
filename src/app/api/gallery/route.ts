import { NextResponse } from "next/server";
import { fetchPublicGalleryData } from "@/lib/data/publicGallery";

export async function GET() {
  const data = await fetchPublicGalleryData();
  if (!data) {
    return NextResponse.json(
      { error: "Unable to load gallery data." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(data, {
    headers: {
      "Cache-Control":
        "public, max-age=15, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
