import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/lib/data/types";

export const LEGACY_ADMIN_COOKIE_NAME = "lumina_admin_session";

export interface VerifiedAdminSession {
  authenticated: true;
  email: string;
  role: "admin";
  userId: string;
  mode: "supabase";
}

/**
 * Verifies that the current request carries a valid Supabase Auth session
 * belonging to a user with the 'admin' role in public.user_roles.
 */
export async function getVerifiedAdminSession(): Promise<
  VerifiedAdminSession | { authenticated: false }
> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { authenticated: false };

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return { authenticated: false };

  const adminClient = createAdminSupabaseClient();
  const roleQuery = adminClient ?? supabase;
  const { data: roleRow, error: roleError } = await roleQuery
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) return { authenticated: false };

  const role = roleRow?.role as AppRole | undefined;
  if (role === "admin") {
    return {
      authenticated: true,
      email: user.email ?? "admin",
      role: "admin",
      userId: user.id,
      mode: "supabase",
    };
  }

  return { authenticated: false };
}
