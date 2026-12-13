import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getVerifiedAdminSession,
  timingSafeEqualStr,
} from "@/lib/auth/adminSession";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/lib/data/types";

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({
      authenticated: false,
      envAdminConfigured: Boolean(
        process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
      ),
    });
  }

  return NextResponse.json({
    authenticated: true,
    email: session.email,
    role: session.role,
    mode: session.mode,
  });
}

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter both email and password." },
      { status: 400 }
    );
  }

  // Path 1: Direct Admin Mode credentials from server environment
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD;

  if (
    envEmail &&
    envPassword &&
    timingSafeEqualStr(email, envEmail) &&
    timingSafeEqualStr(password, envPassword)
  ) {
    // Optionally link to a matching Supabase user ID for audit logs & judging scores
    let linkedUserId: string | undefined;
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      const { data: usersPage } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 100,
      });
      const matched = usersPage?.users?.find(
        (u) => u.email?.toLowerCase() === email
      );
      if (matched) linkedUserId = matched.id;
    }

    const token = createAdminSessionToken({
      email,
      role: "admin",
      userId: linkedUserId,
    });
    if (!token) {
      return NextResponse.json(
        {
          error:
            "Server signing secret missing. Set ADMIN_SESSION_SECRET or SUPABASE_SERVICE_ROLE_KEY.",
        },
        { status: 500 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      email,
      role: "admin",
      mode: "cookie",
    });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    return res;
  }

  // Path 2: Supabase Auth user with admin or judge role in public.user_roles
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication service is not configured." },
      { status: 503 }
    );
  }

  const { data: signInData, error: signInErr } =
    await supabase.auth.signInWithPassword({ email, password });

  if (signInErr || !signInData.user) {
    return NextResponse.json(
      { error: "Invalid admin credentials." },
      { status: 401 }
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
  if (role !== "admin" && role !== "judge") {
    return NextResponse.json(
      {
        error: `Account ${email} currently has the 'competitor' role. Assign 'admin' or 'judge' in public.user_roles (UUID: ${signInData.user.id}) or sign in with configured ADMIN_EMAIL/ADMIN_PASSWORD credentials.`,
        userId: signInData.user.id,
      },
      { status: 403 }
    );
  }

  const token = createAdminSessionToken({
    email: signInData.user.email ?? email,
    role,
    userId: signInData.user.id,
  });

  const res = NextResponse.json({
    ok: true,
    email: signInData.user.email ?? email,
    role,
    mode: "supabase",
  });

  if (token) {
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
  }

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
