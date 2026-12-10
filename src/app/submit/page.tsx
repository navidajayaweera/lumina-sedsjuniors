"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import exifr from "exifr";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Upload,
} from "lucide-react";
import {
  OPEN_CATEGORIES,
  SRI_LANKA_DISTRICTS,
  YOUNG_SUBJECT_TAGS,
  type CompetitionTrack,
  type OpenCategory,
  type SubmissionCategory,
} from "@/lib/competition/constants";
import {
  isEligibleForYoungTrack,
  step1CompetitorSchema,
  step2EntrySchema,
  step3TelemetrySchema,
  step4EthicsSchema,
  type Step1CompetitorValues,
  type Step2EntryValues,
  type Step3TelemetryValues,
  type Step4EthicsValues,
} from "@/lib/competition/validation";
import { useLumina } from "@/lib/data/store";
import type { GallerySubmission } from "@/lib/data/types";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";

const STEP_TITLES = [
  "Competitor",
  "Entry & Category",
  "Files & Telemetry",
  "Ethics & Submit",
];

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function SubmitWizardContent() {
  const searchParams = useSearchParams();
  const {
    user,
    authLoading,
    schemaReady,
    competitorProfile,
    submitEntry,
    getMyQuota,
    setDrawerOpen,
  } = useLumina();

  const initialTrackParam = searchParams.get("track");
  const initialCatParam = searchParams.get("category");

  const defaultTrack: CompetitionTrack =
    initialTrackParam === "YOUNG" ? "YOUNG" : "OPEN";

  const [step, setStep] = useState(1);
  const [receipt, setReceipt] = useState<GallerySubmission | null>(null);
  const [processedFile, setProcessedFile] = useState<File | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exifDetected, setExifDetected] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form1 = useForm<Step1CompetitorValues>({
    resolver: zodResolver(step1CompetitorSchema),
    defaultValues: {
      fullName: "",
      dateOfBirth: "",
      affiliation: "",
      whatsappPhone: "",
      email: "",
      district: "Colombo",
      track: defaultTrack,
    },
  });

  // Sync authenticated user email & existing competitor profile from Supabase
  useEffect(() => {
    if (user?.email) {
      form1.setValue("email", user.email);
    }
    if (competitorProfile) {
      form1.setValue("fullName", competitorProfile.fullName);
      form1.setValue("dateOfBirth", competitorProfile.dateOfBirth);
      form1.setValue("affiliation", competitorProfile.affiliation);
      form1.setValue("whatsappPhone", competitorProfile.whatsappPhone);
      form1.setValue("district", competitorProfile.district);
      if (competitorProfile.lockedTrack) {
        form1.setValue("track", competitorProfile.lockedTrack);
      }
    }
  }, [user, competitorProfile, form1]);

  // Clean up object URL on unmount/change
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const watchedDob = form1.watch("dateOfBirth");
  const watchedTrack = form1.watch("track");

  const youngEligible = watchedDob ? isEligibleForYoungTrack(watchedDob) : true;
  const trackQuota = getMyQuota(watchedTrack);
  const lockedTrack = trackQuota.lockedTrack;

  useEffect(() => {
    if (lockedTrack && watchedTrack !== lockedTrack) {
      form1.setValue("track", lockedTrack);
    }
  }, [lockedTrack, watchedTrack, form1]);

  useEffect(() => {
    if (watchedDob && !youngEligible && watchedTrack === "YOUNG" && !lockedTrack) {
      form1.setValue("track", "OPEN");
    }
  }, [watchedDob, youngEligible, watchedTrack, lockedTrack, form1]);

  const defaultCategory: SubmissionCategory =
    watchedTrack === "YOUNG"
      ? "YOUNG_GENERAL"
      : OPEN_CATEGORIES.some((c) => c.id === initialCatParam)
      ? (initialCatParam as OpenCategory)
      : "DEEP_SKY";

  const form2 = useForm<Step2EntryValues>({
    resolver: zodResolver(step2EntrySchema),
    defaultValues: {
      title: "",
      category: defaultCategory,
      subjectTag: "Deep Sky",
      captureDate: "",
      captureLocation: "",
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "",
    },
  });

  useEffect(() => {
    if (watchedTrack === "YOUNG") {
      form2.setValue("category", "YOUNG_GENERAL");
    } else if (form2.getValues("category") === "YOUNG_GENERAL") {
      form2.setValue("category", "DEEP_SKY");
    }
  }, [watchedTrack, form2]);

  const watchedCategory = form2.watch("category");
  const catQuota = getMyQuota(watchedTrack, watchedCategory);

  const form3 = useForm<Step3TelemetryValues>({
    resolver: zodResolver(step3TelemetrySchema),
    defaultValues: {
      processedFileName: "",
      processedFileSize: 0,
      rawFileName: "",
      rawFileSize: 0,
      masterFileName: "",
      cameraModel: "",
      opticsModel: "",
      focalLengthMm: "",
      mountTracker: "",
      iso: "",
      shutterExposure: "",
      apertureF: "",
      processingSoftware: "",
      processingNotes: "",
    },
  });

  const form4 = useForm<Step4EthicsValues>({
    resolver: zodResolver(step4EthicsSchema),
  });

  const handleProcessedUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessedFile(file);
    form3.setValue("processedFileName", file.name, { shouldValidate: true });
    form3.setValue("processedFileSize", file.size, { shouldValidate: true });

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      const exif = await exifr.parse(file);
      if (exif) {
        setExifDetected(true);
        if (exif.Model && !form3.getValues("cameraModel")) {
          form3.setValue("cameraModel", String(exif.Model));
        }
        if (exif.ISO && !form3.getValues("iso")) {
          form3.setValue("iso", `ISO ${exif.ISO}`);
        }
        if (exif.FNumber && !form3.getValues("apertureF")) {
          form3.setValue("apertureF", `f/${exif.FNumber}`);
        }
        if (exif.FocalLength && !form3.getValues("focalLengthMm")) {
          form3.setValue("focalLengthMm", `${Math.round(exif.FocalLength)} mm`);
        }
        if (exif.ExposureTime && !form3.getValues("shutterExposure")) {
          const exp =
            exif.ExposureTime < 1
              ? `1/${Math.round(1 / exif.ExposureTime)}s`
              : `${exif.ExposureTime}s`;
          form3.setValue("shutterExposure", exp);
        }
      }
    } catch {
      // EXIF parsing optional when metadata is stripped from exported file
    }
  };

  const handleRawUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRawFile(file);
    form3.setValue("rawFileName", file.name, { shouldValidate: true });
    form3.setValue("rawFileSize", file.size, { shouldValidate: true });
  };

  const onNext1 = form1.handleSubmit(() => setStep(2));
  const onNext2 = form2.handleSubmit(() => {
    if (catQuota.used >= catQuota.limit) {
      form2.setError("category", {
        message: "You have reached the entry limit for this track/category.",
      });
      return;
    }
    setStep(3);
  });
  const onNext3 = form3.handleSubmit(() => {
    if (!processedFile || !rawFile) {
      return;
    }
    setStep(4);
  });

  const onSubmitFinal = form4.handleSubmit(async () => {
    if (!processedFile || !rawFile) {
      setSubmitError("Both processed image and unedited RAW verification file are required.");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    setUploadProgress(5);
    setUploadStage("Preparing submission...");

    try {
      const v1 = form1.getValues();
      const v2 = form2.getValues();
      const v3 = form3.getValues();

      const created = await submitEntry({
        profile: {
          fullName: v1.fullName,
          dateOfBirth: v1.dateOfBirth,
          affiliation: v1.affiliation,
          whatsappPhone: v1.whatsappPhone,
          district: v1.district,
        },
        entry: {
          track: v1.track,
          category: v2.category,
          subjectTag:
            v1.track === "YOUNG"
              ? v2.subjectTag || "Nightscapes"
              : OPEN_CATEGORIES.find((c) => c.id === v2.category)?.shortName ||
                "Open",
          title: v2.title,
          description: v2.description,
          captureDate: v2.captureDate,
          captureLocation: `${v2.captureLocation}, ${v1.district}`,
          isMobileCapture: v2.isMobileCapture,
          astroprocessorOptIn: v2.astroprocessorOptIn,
          cameraModel: v3.cameraModel,
          opticsModel: v3.opticsModel,
          focalLengthMm: v3.focalLengthMm,
          mountTracker: v3.mountTracker || "Fixed Tripod",
          iso: v3.iso,
          shutterExposure: v3.shutterExposure,
          apertureF: v3.apertureF,
          processingSoftware: v3.processingSoftware,
          processingNotes: v3.processingNotes || "",
        },
        processedFile,
        rawFile,
        onProgress: (stage, pct) => {
          setUploadStage(stage);
          setUploadProgress(pct);
        },
      });

      setReceipt(created);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Submission failed. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  });

  if (authLoading) {
    return (
      <div className="mx-auto flex max-w-[820px] items-center justify-center gap-2 px-4 py-28 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Checking account session...
      </div>
    );
  }

  if (!user) {
    const queryStr = searchParams.toString();
    const redirectTarget = queryStr ? `/submit?${queryStr}` : "/submit";
    return (
      <div className="pb-16">
        <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
          <div
            aria-hidden="true"
            className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
          />
          <div className="relative mx-auto max-w-[820px] text-center">
            <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Submit <span className="text-[#7E98B8]">Photograph</span>
            </h1>
            <p className="mt-2 text-sm text-[#9FB5D1]">
              Sign in or create your competitor account to submit entries and
              upload private RAW verification files.
            </p>
          </div>
        </section>

        <div className="px-4 sm:px-6">
          <AuthPanel
            title="Sign In to Submit"
            subtitle="Your account securely links your competitor profile, entry quota, and private RAW verification files."
            redirectTo={redirectTarget}
          />
        </div>
      </div>
    );
  }

  if (receipt) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: FLUID_EASE }}
          className="card-spotlight-hover rounded-3xl p-8 text-center sm:p-12"
        >
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h1 className="mt-5 text-2xl font-bold text-slate-50 sm:text-3xl">
            Submission Received
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your processed photograph and private RAW verification file have
            been saved to the Lumina &apos;26 portal for committee review.
          </p>

          <div className="glass-subtle mx-auto mt-8 max-w-md rounded-2xl p-6 text-left text-xs">
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Entry Code</span>
              <span className="font-mono font-semibold text-blue-200">
                {receipt.entryCode}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Title</span>
              <span className="text-slate-100">{receipt.title}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Division</span>
              <span className="text-slate-100">{receipt.track}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Verification File</span>
              <span className="truncate pl-4 font-mono text-slate-300">
                {receipt.rawFileName}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Status</span>
              <span className="text-amber-300">Pending Verification</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="cta-primary rounded-full px-6 py-3 text-xs font-semibold"
            >
              View My Entries
            </button>
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setProcessedFile(null);
                setRawFile(null);
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                setPreviewUrl(null);
                setExifDetected(false);
                setUploadProgress(0);
                setUploadStage("");
                setStep(2);
                form2.reset({
                  ...form2.getValues(),
                  title: "",
                  description: "",
                });
                form3.reset();
                form4.reset();
              }}
              className="glass-interactive rounded-full px-6 py-3 text-xs font-medium text-slate-200"
            >
              Submit Another Photograph
            </button>
            <Link
              href="/gallery"
              className="glass-subtle rounded-full px-6 py-3 text-xs font-medium text-slate-300 hover:text-white"
            >
              View Gallery
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
        />
        <div className="relative mx-auto max-w-[820px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Submit <span className="text-[#7E98B8]">Photograph</span>
          </h1>
          <p className="mt-2 text-sm text-[#9FB5D1]">
            Jan 1 – Dec 28, 2026 · Signed in as{" "}
            <span className="font-mono text-blue-200">{user.email}</span>
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[820px] px-4 sm:px-6">
        {!schemaReady && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-200">
                Database Tables Pending Initialization
              </p>
              <p className="mt-1 text-amber-100/85">
                Run <code className="font-mono">supabase/setup_all.sql</code> in
                your Supabase SQL Editor to create the competition tables and
                RLS policies before submitting entries.
              </p>
            </div>
          </div>
        )}

        {/* Stepper */}
        <nav aria-label="Submission steps" className="mt-4">
          <ol className="grid grid-cols-4 gap-2 sm:gap-4">
            {STEP_TITLES.map((label, index) => {
              const idx = index + 1;
              const active = step === idx;
              const done = step > idx;
              return (
                <li key={label} className="space-y-2">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      done
                        ? "bg-emerald-400/75"
                        : active
                        ? "glass-bar-fill"
                        : "bg-white/10"
                    }`}
                  />
                  <p
                    className={`text-xs font-medium ${
                      active
                        ? "text-blue-200"
                        : done
                        ? "text-emerald-300"
                        : "text-slate-500"
                    }`}
                  >
                    <span className="mr-1.5 font-mono">{idx}.</span>
                    <span className="hidden sm:inline">{label}</span>
                  </p>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Wizard Card */}
        <div className="card-spotlight-hover mt-8 rounded-3xl p-6 sm:p-10">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.form
                key="step1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: FLUID_EASE }}
                onSubmit={onNext1}
                className="space-y-6"
              >
                <h2 className="text-lg font-semibold text-slate-100">
                  1. Competitor Registration &amp; Division
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <input
                      {...form1.register("fullName")}
                      placeholder="Your full name"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form1.formState.errors.fullName && (
                      <p className="mt-1 text-xs text-red-300">
                        {form1.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      {...form1.register("dateOfBirth")}
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form1.formState.errors.dateOfBirth && (
                      <p className="mt-1 text-xs text-red-300">
                        {form1.formState.errors.dateOfBirth.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Account Email (Verified)
                    </label>
                    <input
                      type="email"
                      readOnly
                      {...form1.register("email")}
                      className="glass-subtle mt-1.5 w-full cursor-not-allowed rounded-xl px-4 py-2.5 text-sm text-slate-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Contact Phone Number
                    </label>
                    <input
                      {...form1.register("whatsappPhone")}
                      placeholder="+94 7X XXX XXXX"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form1.formState.errors.whatsappPhone && (
                      <p className="mt-1 text-xs text-red-300">
                        {form1.formState.errors.whatsappPhone.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      School / Society / Independent
                    </label>
                    <input
                      {...form1.register("affiliation")}
                      placeholder="School astronomy society or Independent"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form1.formState.errors.affiliation && (
                      <p className="mt-1 text-xs text-red-300">
                        {form1.formState.errors.affiliation.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      District
                    </label>
                    <select
                      {...form1.register("district")}
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    >
                      {SRI_LANKA_DISTRICTS.map((d) => (
                        <option key={d} value={d} className="bg-[#001845]">
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Division Selection */}
                <div className="border-t border-blue-200/15 pt-6">
                  <label className="block text-xs font-medium text-slate-300">
                    Competition Division (1 division per competitor)
                  </label>
                  {lockedTrack && (
                    <p className="mt-1 text-xs text-blue-300">
                      Your account is locked to the {lockedTrack} division based
                      on your existing submission.
                    </p>
                  )}

                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={
                        (Boolean(watchedDob) && !youngEligible) ||
                        (lockedTrack !== null && lockedTrack !== "YOUNG")
                      }
                      onClick={() => form1.setValue("track", "YOUNG")}
                      className={`rounded-2xl border p-5 text-left transition-colors ${
                        watchedTrack === "YOUNG"
                          ? "border-blue-300/55 bg-blue-500/15"
                          : "glass-subtle"
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <p className="text-sm font-semibold text-slate-100">
                        Young Competition
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Age 18 &amp; below · Max 5 entries total
                      </p>
                      {watchedDob && !youngEligible && (
                        <p className="mt-2 text-[11px] text-amber-300">
                          DOB indicates age over 18 on Dec 28, 2026
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={lockedTrack !== null && lockedTrack !== "OPEN"}
                      onClick={() => form1.setValue("track", "OPEN")}
                      className={`rounded-2xl border p-5 text-left transition-colors ${
                        watchedTrack === "OPEN"
                          ? "border-blue-300/55 bg-blue-500/15"
                          : "glass-subtle"
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <p className="text-sm font-semibold text-slate-100">
                        Open Competition
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        All ages · 4 categories · Max 3 per category
                      </p>
                    </button>
                  </div>

                  {form1.formState.errors.track && (
                    <p className="mt-2 text-xs text-red-300">
                      {form1.formState.errors.track.message}
                    </p>
                  )}
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    className="cta-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-semibold"
                  >
                    Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.form>
            )}

            {step === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: FLUID_EASE }}
                onSubmit={onNext2}
                className="space-y-6"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <h2 className="text-lg font-semibold text-slate-100">
                    2. Entry Details &amp; Quota
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-blue-200">
                    {catQuota.used} of {catQuota.limit} used
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Photograph Title
                    </label>
                    <input
                      {...form2.register("title")}
                      placeholder="Enter a descriptive title for your photograph"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.title && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.title.message}
                      </p>
                    )}
                  </div>

                  {watchedTrack === "OPEN" ? (
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Open Category
                      </label>
                      <select
                        {...form2.register("category")}
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      >
                        {OPEN_CATEGORIES.map((cat) => (
                          <option
                            key={cat.id}
                            value={cat.id}
                            className="bg-[#001845]"
                          >
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      {form2.formState.errors.category && (
                        <p className="mt-1 text-xs text-red-300">
                          {form2.formState.errors.category.message}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Subject Focus
                      </label>
                      <select
                        {...form2.register("subjectTag")}
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      >
                        {YOUNG_SUBJECT_TAGS.map((tag) => (
                          <option
                            key={tag}
                            value={tag}
                            className="bg-[#001845]"
                          >
                            {tag}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Capture Date (Jan 1 – Dec 28, 2026)
                    </label>
                    <input
                      type="date"
                      min="2026-01-01"
                      max="2026-12-28"
                      {...form2.register("captureDate")}
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.captureDate && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.captureDate.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Capture Location in Sri Lanka
                    </label>
                    <input
                      {...form2.register("captureLocation")}
                      placeholder="City, observatory, or dark-sky location"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.captureLocation && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.captureLocation.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Target &amp; Acquisition Story
                    </label>
                    <textarea
                      rows={3}
                      {...form2.register("description")}
                      placeholder="Describe the celestial object, sky conditions, and framing."
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.description && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.description.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-3 border-t border-blue-200/15 pt-5 sm:grid-cols-2">
                  <label className="glass-subtle flex cursor-pointer items-start gap-3 rounded-xl p-4 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      {...form2.register("isMobileCapture")}
                      className="mt-0.5 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      <strong className="block text-slate-100">
                        Smartphone Capture
                      </strong>
                      Opt into Best Mobile Photograph (captured exclusively on a
                      mobile device).
                    </span>
                  </label>

                  <label className="glass-subtle flex cursor-pointer items-start gap-3 rounded-xl p-4 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      {...form2.register("astroprocessorOptIn")}
                      className="mt-0.5 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      <strong className="block text-slate-100">
                        Best Astroprocessor Opt-In
                      </strong>
                      Consider this entry for pre- and post-processing mastery.
                    </span>
                  </label>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="glass-interactive inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-slate-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="cta-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-semibold"
                  >
                    Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.form>
            )}

            {step === 3 && (
              <motion.form
                key="step3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: FLUID_EASE }}
                onSubmit={onNext3}
                className="space-y-6"
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold text-slate-100">
                    3. Verification Files &amp; EXIF Telemetry
                  </h2>
                  {exifDetected && (
                    <span className="text-xs text-emerald-300">
                      EXIF prefilled from image
                    </span>
                  )}
                </div>

                {/* Dual File Upload */}
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="glass-subtle flex cursor-pointer flex-col justify-between rounded-2xl border-dashed p-5 transition-colors hover:border-blue-300/45">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <Upload className="h-4 w-4 text-blue-300" />
                        Final Processed Image
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        High-resolution JPEG or PNG (max 25 MB)
                      </p>
                    </div>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleProcessedUpload}
                      className="sr-only"
                    />
                    {previewUrl && (
                      <div className="mt-3 overflow-hidden rounded-xl bg-[#020611]">
                        <img
                          src={previewUrl}
                          alt="Selected processed image preview"
                          className="aspect-[16/10] w-full object-contain"
                        />
                      </div>
                    )}
                    <p className="mt-3 truncate font-mono text-xs text-blue-200">
                      {processedFile
                        ? `${processedFile.name} (${formatBytes(processedFile.size)})`
                        : "Select processed file..."}
                    </p>
                    {(form3.formState.errors.processedFileName ||
                      form3.formState.errors.processedFileSize) && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.processedFileName?.message ||
                          form3.formState.errors.processedFileSize?.message}
                      </p>
                    )}
                  </label>

                  <label className="glass-subtle flex cursor-pointer flex-col justify-between rounded-2xl border-dashed p-5 transition-colors hover:border-blue-300/45">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <Upload className="h-4 w-4 text-blue-300" />
                        Mandatory Unedited RAW
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        .CR2, .CR3, .NEF, .ARW, .DNG, .TIFF or untouched
                        smartphone JPG (max 50 MB)
                      </p>
                    </div>
                    <input
                      type="file"
                      accept=".cr2,.cr3,.nef,.arw,.dng,.orf,.raf,.rw2,.pef,.tiff,.tif,.jpg,.jpeg"
                      onChange={handleRawUpload}
                      className="sr-only"
                    />
                    <div className="mt-4">
                      <p className="truncate font-mono text-xs text-blue-200">
                        {rawFile
                          ? `${rawFile.name} (${formatBytes(rawFile.size)})`
                          : "Select unedited RAW..."}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Stored privately — accessible only to you and the
                        Judging Panel.
                      </p>
                    </div>
                    {(form3.formState.errors.rawFileName ||
                      form3.formState.errors.rawFileSize) && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.rawFileName?.message ||
                          form3.formState.errors.rawFileSize?.message}
                      </p>
                    )}
                  </label>
                </div>

                {/* Structured EXIF / Gear */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Camera / Smartphone Model
                    </label>
                    <input
                      {...form3.register("cameraModel")}
                      placeholder="Camera or smartphone model"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.cameraModel && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.cameraModel.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Lens / Telescope
                    </label>
                    <input
                      {...form3.register("opticsModel")}
                      placeholder="Lens or telescope model"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.opticsModel && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.opticsModel.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Focal Length
                    </label>
                    <input
                      {...form3.register("focalLengthMm")}
                      placeholder="e.g., 135 mm"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.focalLengthMm && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.focalLengthMm.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Mount / Tracker
                    </label>
                    <input
                      {...form3.register("mountTracker")}
                      placeholder="Tracking mount or Fixed Tripod"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      ISO
                    </label>
                    <input
                      {...form3.register("iso")}
                      placeholder="e.g., ISO 1600"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.iso && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.iso.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Exposure Time / Integration
                    </label>
                    <input
                      {...form3.register("shutterExposure")}
                      placeholder="e.g., 60 x 120s or 15s"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.shutterExposure && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.shutterExposure.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Aperture
                    </label>
                    <input
                      {...form3.register("apertureF")}
                      placeholder="e.g., f/2.8"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.apertureF && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.apertureF.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Processing Software
                    </label>
                    <input
                      {...form3.register("processingSoftware")}
                      placeholder="Calibration & editing software used"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form3.formState.errors.processingSoftware && (
                      <p className="mt-1 text-xs text-red-300">
                        {form3.formState.errors.processingSoftware.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Calibration &amp; Processing Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      {...form3.register("processingNotes")}
                      placeholder="Calibration frames (darks/flats/bias) and stretching steps."
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="glass-interactive inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-slate-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="cta-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-semibold"
                  >
                    Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.form>
            )}

            {step === 4 && (
              <motion.form
                key="step4"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: FLUID_EASE }}
                onSubmit={onSubmitFinal}
                className="space-y-6"
              >
                <h2 className="text-lg font-semibold text-slate-100">
                  4. Ethics &amp; Authenticity Declaration
                </h2>

                {/* Pre-submit summary */}
                <div className="glass-subtle grid gap-3 rounded-2xl p-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[#7E98B8]">Entry Title</span>
                    <p className="mt-0.5 font-medium text-white">
                      {form2.getValues("title")}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7E98B8]">Division</span>
                    <p className="mt-0.5 font-medium text-white">
                      {form1.getValues("track")} · {form2.getValues("category")}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7E98B8]">Processed Image</span>
                    <p className="mt-0.5 truncate font-mono text-blue-200">
                      {processedFile?.name} (
                      {formatBytes(processedFile?.size ?? 0)})
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7E98B8]">Private RAW File</span>
                    <p className="mt-0.5 truncate font-mono text-blue-200">
                      {rawFile?.name} ({formatBytes(rawFile?.size ?? 0)})
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-5 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsOriginalAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I confirm this photograph is 100% self-captured original
                      data, with no stock imagery or remote commercial
                      observatory data (such as iTelescope or Chilescope).
                    </span>
                  </label>
                  {form4.formState.errors.ethicsOriginalAck && (
                    <p className="text-xs text-red-300">
                      {form4.formState.errors.ethicsOriginalAck.message}
                    </p>
                  )}

                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-5 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsNoAiAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I confirm zero AI scene generation, generative fill, or
                      pasted/composite celestial objects were added to the
                      image.
                    </span>
                  </label>
                  {form4.formState.errors.ethicsNoAiAck && (
                    <p className="text-xs text-red-300">
                      {form4.formState.errors.ethicsNoAiAck.message}
                    </p>
                  )}

                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-5 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsLicenseAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I retain full copyright and grant SEDS Juniors and SEDS
                      Sri Lanka a non-exclusive, royalty-free license to exhibit
                      and publish this work with full photographer attribution.
                    </span>
                  </label>
                  {form4.formState.errors.ethicsLicenseAck && (
                    <p className="text-xs text-red-300">
                      {form4.formState.errors.ethicsLicenseAck.message}
                    </p>
                  )}
                </div>

                {submitting && (
                  <div className="glass-subtle rounded-2xl p-4">
                    <div className="flex items-center justify-between text-xs text-blue-200">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {uploadStage}
                      </span>
                      <span className="font-mono tabular-nums">
                        {uploadProgress}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#001233]">
                      <div
                        className="glass-bar-fill h-full rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {submitError && (
                  <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 text-xs text-rose-200">
                    {submitError}
                  </div>
                )}

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep(3)}
                    className="glass-interactive inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-slate-200 disabled:opacity-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !schemaReady}
                    className="cta-primary inline-flex items-center gap-2 rounded-full px-8 py-3 text-xs font-semibold disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Submit Official Entry
                      </>
                    )}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[820px] px-4 py-20 text-sm text-slate-400">
          Loading submission portal...
        </div>
      }
    >
      <SubmitWizardContent />
    </Suspense>
  );
}
