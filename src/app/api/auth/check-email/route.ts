import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const CHECK_EMAIL_LIMIT = 20;
const CHECK_EMAIL_WINDOW_MS = 15 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(
    `check-email:${ip}`,
    CHECK_EMAIL_LIMIT,
    CHECK_EMAIL_WINDOW_MS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { exists: null, error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rate.retryAfterSec),
        },
      }
    );
  }

  let body: { email?: string };
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json(
      { exists: null, error: "Invalid request payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { exists: null, error: "Enter a valid email address." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json({ exists: null }, { headers: NO_STORE_HEADERS });
  }

  try {
    const { data: competitor } = await adminClient
      .from("competitors")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    if (competitor) {
      return NextResponse.json({ exists: true }, { headers: NO_STORE_HEADERS });
    }

    let page = 1;
    const perPage = 1000;
    while (page <= 10) {
      const { data, error } = await adminClient.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error) {
        console.error("[check-email listUsers]", error.message);
        return NextResponse.json(
          { exists: null },
          { headers: NO_STORE_HEADERS }
        );
      }

      const users = data?.users ?? [];
      if (users.some((u) => u.email?.toLowerCase() === email)) {
        return NextResponse.json(
          { exists: true },
          { headers: NO_STORE_HEADERS }
        );
      }

      if (users.length < perPage) {
        return NextResponse.json(
          { exists: false },
          { headers: NO_STORE_HEADERS }
        );
      }

      page += 1;
    }

    return NextResponse.json({ exists: null }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error("[check-email exception]", err);
    return NextResponse.json({ exists: null }, { headers: NO_STORE_HEADERS });
  }
}
