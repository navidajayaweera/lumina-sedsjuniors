import { NextResponse } from "next/server";
import {
  getVerifiedAdminSession,
  LEGACY_ADMIN_COOKIE_NAME,
} from "@/lib/auth/adminSession";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/lib/data/types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const ADMIN_LOGIN_LIMIT = 10;
const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session.authenticated) {
    return NextResponse.json(
      { authenticated: false },
      { headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      email: session.email,
      role: session.role,
      mode: session.mode,
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(
    `admin-login:${ip}`,
    ADMIN_LOGIN_LIMIT,
    ADMIN_LOGIN_WINDOW_MS
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please try again later." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rate.retryAfterSec),
        },
      }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter both email and password." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Something went wrong. Please contact the technical team." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const { data: signInData, error: signInErr } =
    await supabase.auth.signInWithPassword({ email, password });

  if (signInErr || !signInData.user) {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const adminClient = createAdminSupabaseClient();
  const roleLookup = adminClient ?? supabase;
  const { data: roleRow } = await roleLookup
    .from("user_roles")
    .select("role")
    .eq("user_id", signInData.user.id)
    .maybeSingle();

  const role = (roleRow?.role as AppRole | undefined) ?? "competitor";
  if (role !== "admin") {
    await supabase.auth.signOut();
    return NextResponse.json(
      { error: "This account does not have admin access." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      email: signInData.user.email ?? email,
      role: "admin",
      mode: "supabase",
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function DELETE() {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut().catch(() => undefined);
  }

  const res = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  res.cookies.set(LEGACY_ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
