import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/lib/data/types";

export const ADMIN_COOKIE_NAME = "lumina_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface CookiePayload {
  email: string;
  role: "admin" | "judge";
  userId?: string;
  exp: number;
}

export interface VerifiedAdminSession {
  authenticated: true;
  email: string;
  role: "admin" | "judge";
  userId?: string;
  mode: "cookie" | "supabase";
}

function getSigningSecret(): string | null {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    null
  );
}

function signPayload(encoded: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    // Compare against self to keep constant time, then return false
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createAdminSessionToken(params: {
  email: string;
  role: "admin" | "judge";
  userId?: string;
}): string | null {
  const secret = getSigningSecret();
  if (!secret) return null;

  const payload: CookiePayload = {
    email: params.email,
    role: params.role,
    userId: params.userId,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string): CookiePayload | null {
  const secret = getSigningSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = signPayload(encoded, secret);
  if (!timingSafeEqualStr(sig, expected)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as CookiePayload;
    if (
      !parsed ||
      typeof parsed.email !== "string" ||
      (parsed.role !== "admin" && parsed.role !== "judge") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getVerifiedAdminSession(): Promise<
  VerifiedAdminSession | { authenticated: false }
> {
  // 1. Check signed HttpOnly admin cookie
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (token) {
    const payload = verifyAdminSessionToken(token);
    if (payload) {
      return {
        authenticated: true,
        email: payload.email,
        role: payload.role,
        userId: payload.userId,
        mode: "cookie",
      };
    }
  }

  // 2. Fall back to authenticated Supabase user with admin/judge role
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { authenticated: false };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { authenticated: false };

  const adminClient = createAdminSupabaseClient();
  const roleQuery = adminClient ?? supabase;
  const { data: roleRow } = await roleQuery
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const role = roleRow?.role as AppRole | undefined;
  if (role === "admin" || role === "judge") {
    return {
      authenticated: true,
      email: user.email ?? "admin",
      role,
      userId: user.id,
      mode: "supabase",
    };
  }

  return { authenticated: false };
}
