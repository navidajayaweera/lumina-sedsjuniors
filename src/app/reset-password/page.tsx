"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLumina } from "@/lib/data/store";
import { GENERIC_CONTACT_ERROR } from "@/lib/userErrors";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { user, authLoading } = useLumina();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(GENERIC_CONTACT_ERROR);
      return;
    }

    setLoading(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        const msg = updateErr.message.toLowerCase();
        if (msg.includes("different from the old password") || msg.includes("same password")) {
          setError("Please choose a new password different from your current password.");
          return;
        }
        console.error("[ResetPassword updateUser]", updateErr.message);
        setError(GENERIC_CONTACT_ERROR);
        return;
      }
      setDone(true);
    } catch (err) {
      console.error("[ResetPassword exception]", err);
      setError(GENERIC_CONTACT_ERROR);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative -mt-20 pb-20 pt-32 sm:-mt-24 sm:pt-36">
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-55"
      />
      <div className="relative mx-auto max-w-md px-4 sm:px-6">
        <div className="glass mx-auto w-full max-w-md rounded-3xl p-7 sm:p-9">
          {authLoading ? (
            <div className="py-8 text-center text-sm text-slate-300">
              <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-blue-300" />
              Verifying reset session...
            </div>
          ) : done ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-white">
                Password Updated
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                Your password has been updated and you are signed in.
              </p>
              <button
                type="button"
                onClick={() => router.replace("/submit")}
                className="cta-primary mt-6 inline-flex w-full items-center justify-center rounded-full py-3 text-xs font-semibold"
              >
                Continue to Submit
              </button>
            </div>
          ) : !user ? (
            <div className="text-center">
              <KeyRound className="mx-auto h-9 w-9 text-blue-300" />
              <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-white">
                Reset Link Expired
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                This password reset session is missing or expired. Request a new
                reset link from the sign-in page.
              </p>
              <Link
                href="/login?next=/submit"
                className="cta-primary mt-6 inline-flex w-full items-center justify-center rounded-full py-3 text-xs font-semibold"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center">
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">
                  Set New Password
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
                  Choose a new password for {user.email}.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#8FA8C8] focus:border-blue-300/55 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#8FA8C8] focus:border-blue-300/55 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="cta-primary mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-semibold disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Update Password
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
