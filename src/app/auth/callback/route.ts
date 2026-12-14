import { NextResponse } from "next/server";
import type { EmailOtpType, User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/env";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

async function ensureCompetitorProfile(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  user: User
) {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const trackRaw =
    typeof meta.selected_track === "string"
      ? meta.selected_track.toUpperCase()
      : null;
  const track = trackRaw === "YOUNG" || trackRaw === "OPEN" ? trackRaw : null;

  if (
    typeof meta.full_name === "string" &&
    meta.full_name.trim() &&
    typeof meta.date_of_birth === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(meta.date_of_birth) &&
    typeof meta.whatsapp_phone === "string" &&
    meta.whatsapp_phone.trim() &&
    typeof meta.district === "string" &&
    meta.district.trim()
  ) {
    const { error } = await supabase.from("competitors").upsert(
      {
        id: user.id,
        full_name: meta.full_name.trim(),
        date_of_birth: meta.date_of_birth,
        affiliation:
          typeof meta.affiliation === "string" ? meta.affiliation.trim() : "",
        whatsapp_phone: meta.whatsapp_phone.trim(),
        email: user.email ?? "",
        district: meta.district.trim(),
        locked_track: track,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id", ignoreDuplicates: true }
    );
    if (error) {
      console.warn("[auth/callback profile upsert]", error.message);
    }
  }
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type") as EmailOtpType | null;
  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "/submit");

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (data.user) {
        await ensureCompetitorProfile(supabase, data.user);
      }
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  } else if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam)) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: typeParam,
    });
    if (!error) {
      if (data.user) {
        await ensureCompetitorProfile(supabase, data.user);
      }
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
