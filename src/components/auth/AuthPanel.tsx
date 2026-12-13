"use client";

import React, { useState } from "react";
import { Loader2, LogIn, UserPlus, CheckCircle2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AuthPanelProps {
  title?: string;
  subtitle?: string;
  redirectTo?: string;
  onAuthenticated?: () => void;
}

export function AuthPanel({
  title = "Competitor Account",
  subtitle = "Sign in or create an account to submit astrophotographs and track verification status.",
  redirectTo = "/submit",
  onAuthenticated,
}: AuthPanelProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError("Enter both your email address and password.");
      return;
    }

    if (mode === "signup") {
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase authentication is not configured.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        onAuthenticated?.();
      } else {
        const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          redirectTo
        )}`;
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: callbackUrl,
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError(
            "An account with this email already exists. Please verify your email if you haven't already, then sign in."
          );
          return;
        }
        if (data.session) {
          onAuthenticated?.();
        } else {
          setNotice(
            `Account created for ${trimmedEmail}. Please verify your email using the confirmation link sent to your inbox (check spam if needed), and then sign in.`
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass mx-auto w-full max-w-md rounded-3xl p-7 transition-colors duration-300 hover:border-blue-300/25 sm:p-9">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-[-0.02em] text-white">
          {title}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1]">
          {subtitle}
        </p>
      </div>

      {/* Mode Toggle */}
      <div className="glass-capsule mt-6 grid grid-cols-2 rounded-full p-1">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
            setNotice(null);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors ${
            mode === "signin"
              ? "glass-pill-active text-white"
              : "text-[#7E98B8] hover:text-white"
          }`}
        >
          <LogIn className="h-3.5 w-3.5" />
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
            setNotice(null);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors ${
            mode === "signup"
              ? "glass-pill-active text-white"
              : "text-[#7E98B8] hover:text-white"
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Create Account
        </button>
      </div>

      {notice ? (
        <div className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-5 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <h3 className="mt-3 text-sm font-semibold text-white">
            Verify Your Email, Then Sign In
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-emerald-100">
            {notice}
          </p>
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setPassword("");
              setConfirmPassword("");
              setMode("signin");
            }}
            className="cta-primary mt-5 inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <LogIn className="h-3.5 w-3.5" />
            Proceed to Sign In
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#8FA8C8] focus:border-blue-300/55 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#8FA8C8] focus:border-blue-300/55 focus:outline-none"
            />
          </div>

          {mode === "signup" && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#8FA8C8] focus:border-blue-300/55 focus:outline-none"
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-blue-300/20 bg-blue-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-blue-100">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300" />
                <span>
                  After creating your account, please verify your email via the
                  confirmation link sent to your inbox, and then sign in.
                </span>
              </div>
            </>
          )}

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
            {mode === "signin" ? "Sign In to Lumina '26" : "Create Account"}
          </button>
        </form>
      )}
    </div>
  );
}
