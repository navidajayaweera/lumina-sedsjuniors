"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  LogIn,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import {
  SRI_LANKA_DISTRICTS,
  type CompetitionTrack,
} from "@/lib/competition/constants";
import {
  isEligibleForYoungTrack,
  isValidSriLankanPhone,
  normalizeSriLankanPhone,
  signupAccountSchema,
} from "@/lib/competition/validation";
import { createClient } from "@/lib/supabase/client";
import { GENERIC_CONTACT_ERROR } from "@/lib/userErrors";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { DobDatePicker } from "@/components/ui/DobDatePicker";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";

type AuthMode = "signin" | "signup" | "forgot";

interface ErrorAction {
  label: string;
  targetMode: AuthMode;
}

interface AuthPanelProps {
  title?: string;
  subtitle?: string;
  redirectTo?: string;
  onAuthenticated?: () => void;
}

const DISTRICT_OPTIONS = SRI_LANKA_DISTRICTS.map((d) => ({
  value: d,
  label: d,
}));

export function AuthPanel({
  title = "Competitor Account",
  subtitle = "Sign in or create an account to submit astrophotographs and track review status.",
  redirectTo = "/submit",
  onAuthenticated,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [signupStep, setSignupStep] = useState<1 | 2>(1);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Signup-only fields
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [district, setDistrict] = useState<string>("Colombo");
  const [selectedTrack, setSelectedTrack] = useState<CompetitionTrack | "">("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<ErrorAction | null>(null);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(
    null
  );

  const youngEligible = dateOfBirth
    ? isEligibleForYoungTrack(dateOfBirth)
    : true;

  useEffect(() => {
    if (dateOfBirth && !youngEligible && selectedTrack === "YOUNG") {
      setSelectedTrack("OPEN");
    }
  }, [dateOfBirth, youngEligible, selectedTrack]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setSignupStep(1);
    setError(null);
    setErrorAction(null);
    setFieldErrors({});
    setNotice(null);
    if (nextMode === "forgot" || nextMode === "signup") {
      setPassword("");
      setConfirmPassword("");
    }
  };

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateSignupStep1 = (): boolean => {
    const errs: Record<string, string> = {};
    const trimmedEmail = email.trim().toLowerCase();

    if (fullName.trim().length < 3) {
      errs.fullName = "Enter your full name.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      errs.dateOfBirth = "Enter a valid date of birth.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = "Enter a valid email address.";
    }
    if (!isValidSriLankanPhone(whatsappPhone)) {
      errs.whatsappPhone =
        "Enter a valid Sri Lankan mobile number (e.g., +94 77 123 4567).";
    }
    if (!district || district.length < 2) {
      errs.district = "Select your district.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return false;
    }

    setFieldErrors({});
    setError(null);
    return true;
  };

  const handleContinueSignup = () => {
    if (!validateSignupStep1()) return;
    if (dateOfBirth && !isEligibleForYoungTrack(dateOfBirth)) {
      setSelectedTrack("OPEN");
    }
    setSignupStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorAction(null);
    setFieldErrors({});
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();

    if (mode === "signup") {
      if (signupStep === 1) {
        handleContinueSignup();
        return;
      }

      const parsed = signupAccountSchema.safeParse({
        fullName,
        dateOfBirth,
        email: trimmedEmail,
        whatsappPhone,
        affiliation,
        district,
        track: selectedTrack || undefined,
        password,
        confirmPassword,
      });

      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form");
          if (!errs[key]) errs[key] = issue.message;
        }
        setFieldErrors(errs);
        return;
      }

      const supabase = createClient();
      if (!supabase) {
        setError(GENERIC_CONTACT_ERROR);
        return;
      }

      setLoading(true);
      try {
        const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          redirectTo
        )}`;
        const normalizedPhone = normalizeSriLankanPhone(
          parsed.data.whatsappPhone
        );

        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: parsed.data.password,
          options: {
            emailRedirectTo: callbackUrl,
            data: {
              full_name: parsed.data.fullName,
              date_of_birth: parsed.data.dateOfBirth,
              whatsapp_phone: normalizedPhone,
              affiliation: parsed.data.affiliation,
              district: parsed.data.district,
              selected_track: parsed.data.track,
            },
          },
        });

        if (signUpErr) {
          const msg = signUpErr.message.toLowerCase();
          if (
            msg.includes("already registered") ||
            msg.includes("already exists")
          ) {
            setError(
              "An account with this email already exists. Try signing in instead."
            );
            setErrorAction({ label: "Sign In Instead", targetMode: "signin" });
            return;
          }
          if (msg.includes("rate limit") || msg.includes("too many")) {
            setError(
              "Too many attempts right now. Please wait a few minutes and try again."
            );
            return;
          }
          if (msg.includes("password")) {
            setError("Please choose a stronger password (at least 6 characters).");
            return;
          }
          console.error("[AuthPanel signup]", signUpErr.message);
          setError(GENERIC_CONTACT_ERROR);
          return;
        }

        if (
          data.user &&
          data.user.identities &&
          data.user.identities.length === 0
        ) {
          setError(
            "An account with this email already exists. Try signing in instead."
          );
          setErrorAction({ label: "Sign In Instead", targetMode: "signin" });
          return;
        }

        if (data.session && data.user) {
          await supabase.from("competitors").upsert(
            {
              id: data.user.id,
              full_name: parsed.data.fullName,
              date_of_birth: parsed.data.dateOfBirth,
              affiliation: parsed.data.affiliation,
              whatsapp_phone: normalizedPhone,
              email: trimmedEmail,
              district: parsed.data.district,
              locked_track: parsed.data.track,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
          onAuthenticated?.();
        } else {
          setNotice({
            title: "Verify Your Email",
            body: `Your ${
              parsed.data.track === "YOUNG"
                ? "Young Competition"
                : "Open Competition"
            } account has been created for ${trimmedEmail}. Open the confirmation link sent to your inbox (check spam if needed), then sign in.`,
          });
        }
      } catch (err) {
        console.error("[AuthPanel signup exception]", err);
        setError(GENERIC_CONTACT_ERROR);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!trimmedEmail) {
      setError("Enter your email address.");
      return;
    }

    if (mode !== "forgot" && !password) {
      setError("Enter both your email address and password.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase authentication is not configured.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot") {
        const resetRedirect = `${window.location.origin}/auth/callback?next=/reset-password`;
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          trimmedEmail,
          { redirectTo: resetRedirect }
        );
        if (resetErr) {
          const msg = resetErr.message.toLowerCase();
          if (msg.includes("rate limit") || msg.includes("too many")) {
            setError(
              "Too many reset requests. Please wait a few minutes and try again."
            );
            return;
          }
          console.error("[AuthPanel resetPassword]", resetErr.message);
          setError(GENERIC_CONTACT_ERROR);
          return;
        }

        setNotice({
          title: "Password Reset Link Sent",
          body: `If an account exists for ${trimmedEmail}, we've sent a password reset link. Open the link in your inbox (check spam if needed) to set a new password.`,
        });
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (signInErr) {
        const msg = signInErr.message.toLowerCase();
        if (msg.includes("email not confirmed")) {
          setError(
            "Your email is not verified yet. Please confirm via the link sent to your inbox, then sign in."
          );
          return;
        }

        if (msg.includes("invalid login credentials")) {
          try {
            const checkRes = await fetch("/api/auth/check-email", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: trimmedEmail }),
            });
            if (checkRes.ok) {
              const checkData = (await checkRes.json()) as {
                exists?: boolean | null;
              };
              if (checkData.exists === false) {
                setError(
                  "No account exists with this email address. Would you like to create a new account?"
                );
                setErrorAction({
                  label: "Create New Account",
                  targetMode: "signup",
                });
                return;
              }
            }
          } catch (checkErr) {
            console.error("[AuthPanel check-email]", checkErr);
          }

          setError(
            "Incorrect email or password. Please check your credentials or reset your password."
          );
          setErrorAction({ label: "Reset Password", targetMode: "forgot" });
          return;
        }

        if (msg.includes("rate limit") || msg.includes("too many")) {
          setError(
            "Too many sign-in attempts. Please wait a few minutes and try again."
          );
          return;
        }

        console.error("[AuthPanel signIn]", signInErr.message);
        setError(GENERIC_CONTACT_ERROR);
        return;
      }
      onAuthenticated?.();
    } catch (err) {
      console.error("[AuthPanel auth exception]", err);
      setError(GENERIC_CONTACT_ERROR);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`glass mx-auto w-full rounded-3xl transition-all duration-300 hover:border-blue-300/25 ${
        mode === "signup"
          ? "max-w-2xl p-7 sm:p-11"
          : "max-w-md p-7 sm:p-9"
      }`}
    >
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-[-0.02em] text-white sm:text-3xl">
          {mode === "forgot"
            ? "Reset Password"
            : mode === "signup"
              ? "Create Account"
              : title}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[#9FB5D1]">
          {mode === "forgot"
            ? "Enter your email address and we'll send you a password reset link."
            : mode === "signup"
              ? signupStep === 1
                ? "Tell us about yourself."
                : "Choose your competition track and password."
              : subtitle}
        </p>
      </div>

      {/* Mode Toggle */}
      {mode !== "forgot" && (
        <div className="glass-capsule mx-auto mt-7 grid max-w-xs grid-cols-2 rounded-full p-1">
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-medium transition-colors ${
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
            onClick={() => switchMode("signup")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-medium transition-colors ${
              mode === "signup"
                ? "glass-pill-active text-white"
                : "text-[#7E98B8] hover:text-white"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Account
          </button>
        </div>
      )}

      {notice ? (
        <div className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-6 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-400" />
          <h3 className="mt-3 text-base font-semibold text-white">
            {notice.title}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-emerald-100">
            {notice.body}
          </p>
          <button
            type="button"
            onClick={() => {
              setPassword("");
              setConfirmPassword("");
              switchMode("signin");
            }}
            className="cta-primary mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-semibold"
          >
            <LogIn className="h-3.5 w-3.5" />
            Proceed to Sign In
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
          {mode === "signup" ? (
            <>
              {/* Clean 2-Step Progress Bar */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setSignupStep(1)}
                  className="text-left"
                >
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      signupStep === 1 ? "glass-bar-fill" : "bg-blue-300/60"
                    }`}
                  />
                  <p
                    className={`mt-2 text-xs font-medium ${
                      signupStep === 1 ? "text-white" : "text-blue-300"
                    }`}
                  >
                    1. Your Details
                  </p>
                </button>
                <div>
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      signupStep === 2 ? "glass-bar-fill" : "bg-white/10"
                    }`}
                  />
                  <p
                    className={`mt-2 text-xs font-medium ${
                      signupStep === 2 ? "text-white" : "text-[#7E98B8]"
                    }`}
                  >
                    2. Track &amp; Password
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {signupStep === 1 ? (
                  <motion.div
                    key="signup-step-1"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: FLUID_EASE }}
                    className="space-y-6 pt-1"
                  >
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Full Name <span className="text-blue-300">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            clearFieldError("fullName");
                          }}
                          placeholder="Your full name"
                          className="glass-subtle mt-2 w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {fieldErrors.fullName && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.fullName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Date of Birth <span className="text-blue-300">*</span>
                        </label>
                        <DobDatePicker
                          value={dateOfBirth}
                          onChange={(val) => {
                            setDateOfBirth(val);
                            clearFieldError("dateOfBirth");
                          }}
                        />
                        {fieldErrors.dateOfBirth && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.dateOfBirth}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Email Address <span className="text-blue-300">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            clearFieldError("email");
                          }}
                          placeholder="you@example.com"
                          className="glass-subtle mt-2 w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {fieldErrors.email && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          WhatsApp Number{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          autoComplete="tel"
                          value={whatsappPhone}
                          onChange={(e) => {
                            setWhatsappPhone(e.target.value);
                            clearFieldError("whatsappPhone");
                          }}
                          placeholder="+94 7X XXX XXXX"
                          className="glass-subtle mt-2 w-full rounded-xl px-4 py-3 font-mono text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {fieldErrors.whatsappPhone && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.whatsappPhone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          School / Astro Society / Organization
                        </label>
                        <input
                          type="text"
                          autoComplete="organization"
                          value={affiliation}
                          onChange={(e) => {
                            setAffiliation(e.target.value);
                            clearFieldError("affiliation");
                          }}
                          className="glass-subtle mt-2 w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          District <span className="text-blue-300">*</span>
                        </label>
                        <div className="mt-2">
                          <GlassSelect
                            ariaLabel="District"
                            variant="field"
                            value={district}
                            onChange={(val) => {
                              setDistrict(val);
                              clearFieldError("district");
                            }}
                            options={DISTRICT_OPTIONS}
                          />
                        </div>
                        {fieldErrors.district && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.district}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleContinueSignup}
                        className="cta-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold"
                      >
                        Continue
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="signup-step-2"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2, ease: FLUID_EASE }}
                    className="space-y-7 pt-1"
                  >
                    {/* Track Selection */}
                    <div className="space-y-3.5">
                      <label className="block text-xs font-medium text-slate-300">
                        Competition Track{" "}
                        <span className="text-blue-300">*</span>
                      </label>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={Boolean(dateOfBirth) && !youngEligible}
                          onClick={() => {
                            setSelectedTrack("YOUNG");
                            clearFieldError("track");
                          }}
                          className={`rounded-2xl border p-5 text-left transition-all sm:p-6 ${
                            selectedTrack === "YOUNG"
                              ? "border-blue-300/65 bg-blue-500/15 shadow-[0_0_28px_-8px_rgba(4,102,200,0.65)]"
                              : "glass-subtle hover:border-blue-300/35"
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                              <Sparkles className="h-4 w-4" />
                            </span>
                            {selectedTrack === "YOUNG" && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-400 text-[#001233]">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <p className="mt-4 text-base font-semibold text-white">
                            Young Competition
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#9FB5D1]">
                            {dateOfBirth && !youngEligible
                              ? "Under 18 only (as of Dec 31, 2026)"
                              : "Under 18 only · Up to 5 entries"}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTrack("OPEN");
                            clearFieldError("track");
                          }}
                          className={`rounded-2xl border p-5 text-left transition-all sm:p-6 ${
                            selectedTrack === "OPEN"
                              ? "border-blue-300/65 bg-blue-500/15 shadow-[0_0_28px_-8px_rgba(4,102,200,0.65)]"
                              : "glass-subtle hover:border-blue-300/35"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                              <Users className="h-4 w-4" />
                            </span>
                            {selectedTrack === "OPEN" && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-400 text-[#001233]">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <p className="mt-4 text-base font-semibold text-white">
                            Open Competition
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#9FB5D1]">
                            All ages · 4 categories (12 max)
                          </p>
                        </button>
                      </div>

                      {fieldErrors.track && (
                        <p className="text-xs text-rose-300">
                          {fieldErrors.track}
                        </p>
                      )}

                      <p className="text-xs leading-relaxed text-[#9FB5D1]">
                        Once selected, your track cannot be changed later.{" "}
                        <Link
                          href="/rules#tracks"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-blue-300 underline decoration-blue-300/50 underline-offset-2 transition-colors hover:text-white"
                        >
                          Read Official Rules
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </p>
                    </div>

                    {/* Password */}
                    <div className="grid gap-5 border-t border-blue-200/15 pt-6 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Password <span className="text-blue-300">*</span>
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            clearFieldError("password");
                          }}
                          placeholder="Min. 6 characters"
                          className="glass-subtle mt-2 w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {fieldErrors.password && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.password}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Confirm Password{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            clearFieldError("confirmPassword");
                          }}
                          placeholder="Re-enter password"
                          className="glass-subtle mt-2 w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {fieldErrors.confirmPassword && (
                          <p className="mt-1.5 text-xs text-rose-300">
                            {fieldErrors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>

                    {error && (
                      <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                        <p>{error}</p>
                        {errorAction && (
                          <button
                            type="button"
                            onClick={() => switchMode(errorAction.targetMode)}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-400/15 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-rose-400/25"
                          >
                            {errorAction.label}
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setError(null);
                          setSignupStep(1);
                        }}
                        className="glass-interactive inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-medium text-slate-200 disabled:opacity-50"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back
                      </button>

                      <button
                        type="submit"
                        disabled={loading}
                        className="cta-primary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold disabled:opacity-60"
                      >
                        {loading && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        Create Account
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            <>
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
                  className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                />
              </div>

              {mode !== "forgot" && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-blue-300 transition-colors hover:text-white"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                  <p>{error}</p>
                  {errorAction && (
                    <button
                      type="button"
                      onClick={() => switchMode(errorAction.targetMode)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-400/15 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-rose-400/25"
                    >
                      {errorAction.label}
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cta-primary mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : mode === "forgot" ? (
                  <KeyRound className="h-3.5 w-3.5" />
                ) : null}
                {mode === "signin"
                  ? "Sign In to Lumina '26"
                  : "Send Password Reset Link"}
              </button>

              {mode === "forgot" && (
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="glass-subtle inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-xs font-medium text-slate-300 transition-colors hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>
              )}
            </>
          )}
        </form>
      )}
    </div>
  );
}
