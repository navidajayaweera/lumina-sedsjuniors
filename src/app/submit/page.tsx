"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import exifr from "exifr";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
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
import type { GallerySubmission } from "@/lib/data/mockData";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";

const STEP_TITLES = [
  "Competitor",
  "Entry & Category",
  "Files & Telemetry",
  "Ethics & Submit",
];

function SubmitWizardContent() {
  const searchParams = useSearchParams();
  const { addSubmission, getQuotaForEmail, setDrawerOpen } = useLumina();

  const initialTrackParam = searchParams.get("track");
  const initialCatParam = searchParams.get("category");

  const defaultTrack: CompetitionTrack =
    initialTrackParam === "YOUNG" ? "YOUNG" : "OPEN";

  const [step, setStep] = useState(1);
  const [receipt, setReceipt] = useState<GallerySubmission | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("/gallery/orion-nebula.jpg");
  const [rawProgress, setRawProgress] = useState<number>(0);
  const [exifDetected, setExifDetected] = useState(false);

  const form1 = useForm<Step1CompetitorValues>({
    resolver: zodResolver(step1CompetitorSchema),
    defaultValues: {
      fullName: "",
      dateOfBirth: "2008-05-14",
      affiliation: "",
      whatsappPhone: "",
      email: "",
      district: "Colombo",
      track: defaultTrack,
    },
  });

  const watchedEmail = form1.watch("email");
  const watchedDob = form1.watch("dateOfBirth");
  const watchedTrack = form1.watch("track");

  const youngEligible = isEligibleForYoungTrack(watchedDob);
  const trackQuota = getQuotaForEmail(
    watchedEmail || "guest@example.lk",
    watchedTrack
  );
  const lockedTrack = trackQuota.lockedTrack;

  useEffect(() => {
    if (lockedTrack && watchedTrack !== lockedTrack) {
      form1.setValue("track", lockedTrack);
    }
  }, [lockedTrack, watchedTrack, form1]);

  useEffect(() => {
    if (!youngEligible && watchedTrack === "YOUNG" && !lockedTrack) {
      form1.setValue("track", "OPEN");
    }
  }, [youngEligible, watchedTrack, lockedTrack, form1]);

  const defaultCategory: SubmissionCategory =
    watchedTrack === "YOUNG"
      ? "YOUNG_GENERAL"
      : (OPEN_CATEGORIES.some((c) => c.id === initialCatParam)
          ? (initialCatParam as OpenCategory)
          : "DEEP_SKY");

  const form2 = useForm<Step2EntryValues>({
    resolver: zodResolver(step2EntrySchema),
    defaultValues: {
      title: "",
      category: defaultCategory,
      subjectTag: "Deep Sky",
      captureDate: "2026-10-15",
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
  const catQuota = getQuotaForEmail(
    watchedEmail || "guest@example.lk",
    watchedTrack,
    watchedCategory
  );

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

    form3.setValue("processedFileName", file.name, { shouldValidate: true });
    form3.setValue("processedFileSize", file.size, { shouldValidate: true });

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
      // EXIF optional if stripped
    }
  };

  const handleRawUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    form3.setValue("rawFileName", file.name, { shouldValidate: true });
    form3.setValue("rawFileSize", file.size, { shouldValidate: true });

    // Resumable upload progress feedback
    setRawProgress(15);
    let current = 15;
    const timer = window.setInterval(() => {
      current += 25;
      if (current >= 100) {
        setRawProgress(100);
        window.clearInterval(timer);
      } else {
        setRawProgress(current);
      }
    }, 140);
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
  const onNext3 = form3.handleSubmit(() => setStep(4));

  const onSubmitFinal = form4.handleSubmit(() => {
    const v1 = form1.getValues();
    const v2 = form2.getValues();
    const v3 = form3.getValues();

    const created = addSubmission({
      competitorEmail: v1.email,
      photographerName: v1.fullName,
      affiliation: v1.affiliation,
      district: v1.district,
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
      imageUrl: previewUrl,
      rawFileName: v3.rawFileName,
      masterFileName: v3.masterFileName || undefined,
      cameraModel: v3.cameraModel,
      opticsModel: v3.opticsModel,
      focalLengthMm: v3.focalLengthMm,
      mountTracker: v3.mountTracker || "Fixed Tripod",
      iso: v3.iso,
      shutterExposure: v3.shutterExposure,
      apertureF: v3.apertureF,
      processingSoftware: v3.processingSoftware,
      processingNotes: v3.processingNotes || "",
    });

    setReceipt(created);
  });

  if (receipt) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: FLUID_EASE }}
          className="glass rounded-3xl p-8 text-center sm:p-12"
        >
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h1 className="mt-5 text-2xl font-bold text-slate-50 sm:text-3xl">
            Submission Received
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your photograph and verification file have been logged for committee
            review.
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
              <span className="font-mono text-slate-300">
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
              Track My Entries
            </button>
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setStep(2);
                form2.reset({
                  ...form2.getValues(),
                  title: "",
                  description: "",
                });
                form3.reset();
                form4.reset();
                setRawProgress(0);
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
          <span className="kicker-pill">4-Step Verified Intake</span>
          <h1 className="mt-4 text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            Submit <span className="text-[#7E98B8]">Photograph</span>
          </h1>
          <p className="mt-2 text-sm text-[#9FB5D1]">
            Jan 1 – Dec 28, 2026 · Processed image + unedited RAW required
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[820px] px-4 sm:px-6">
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
                  <span className="font-mono mr-1.5">{idx}.</span>
                  <span className="hidden sm:inline">{label}</span>
                </p>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Wizard Card */}
      <div className="glass mt-8 rounded-3xl p-6 sm:p-10">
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
                1. Competitor Verification &amp; Division
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <input
                    {...form1.register("fullName")}
                    placeholder="e.g., Kavindu Perera"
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
                    Email Address
                  </label>
                  <input
                    type="email"
                    {...form1.register("email")}
                    placeholder="you@example.com"
                    className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                  />
                  {form1.formState.errors.email && (
                    <p className="mt-1 text-xs text-red-300">
                      {form1.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    WhatsApp Phone Number
                  </label>
                  <input
                    {...form1.register("whatsappPhone")}
                    placeholder="+94 77 123 4567"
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
                    School / Club / Affiliation
                  </label>
                  <input
                    {...form1.register("affiliation")}
                    placeholder="e.g., Royal College Astronomical Society"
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
                    This email is already locked to the {lockedTrack} division.
                  </p>
                )}

                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={
                      !youngEligible || (lockedTrack !== null && lockedTrack !== "YOUNG")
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
                    {!youngEligible && (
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
                    placeholder="e.g., Orion Molecular Cloud Complex"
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
                        <option key={tag} value={tag} className="bg-[#001845]">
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
                    placeholder="e.g., Horton Plains National Park"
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
                    placeholder="Briefly describe the celestial object, sky conditions, and framing."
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
                    phone).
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
                  3. Verification Files &amp; Telemetry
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
                  <p className="mt-4 truncate font-mono text-xs text-blue-200">
                    {form3.watch("processedFileName") || "Select processed file..."}
                  </p>
                  {form3.formState.errors.processedFileName && (
                    <p className="mt-1 text-xs text-red-300">
                      {form3.formState.errors.processedFileName.message}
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
                      .CR2, .NEF, .ARW, .DNG, .TIFF or untouched smartphone JPG
                      (max 150 MB)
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
                      {form3.watch("rawFileName") || "Select unedited RAW..."}
                    </p>
                    {rawProgress > 0 && (
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-blue-300 transition-all duration-200"
                          style={{ width: `${rawProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  {form3.formState.errors.rawFileName && (
                    <p className="mt-1 text-xs text-red-300">
                      {form3.formState.errors.rawFileName.message}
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
                    placeholder="e.g., Canon EOS Ra"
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
                    placeholder="e.g., Samyang 135mm f/2"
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
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Mount / Tracker
                  </label>
                  <input
                    {...form3.register("mountTracker")}
                    placeholder="e.g., Star Adventurer GTi or Fixed Tripod"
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
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Shutter / Integration Time
                  </label>
                  <input
                    {...form3.register("shutterExposure")}
                    placeholder="e.g., 60 x 120s (2h)"
                    className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                  />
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
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Processing Software
                  </label>
                  <input
                    {...form3.register("processingSoftware")}
                    placeholder="e.g., Siril, Seti Astro, Photoshop"
                    className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                  />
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

              <div className="space-y-4">
                <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-5 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    {...form4.register("ethicsOriginalAck")}
                    className="mt-1 rounded border-blue-300/45 bg-transparent"
                  />
                  <span>
                    I confirm this photograph is 100% self-captured original
                    data, with no stock imagery or remote commercial observatory
                    data (such as iTelescope or Chilescope).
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
                    pasted/composite celestial objects were added to the image.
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
                    I retain full copyright and grant SEDS Juniors and SEDS Sri
                    Lanka a non-exclusive, royalty-free license to exhibit and
                    publish this work with full photographer attribution.
                  </span>
                </label>
                {form4.formState.errors.ethicsLicenseAck && (
                  <p className="text-xs text-red-300">
                    {form4.formState.errors.ethicsLicenseAck.message}
                  </p>
                )}
              </div>

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="glass-interactive inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-slate-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button
                  type="submit"
                  className="cta-primary inline-flex items-center gap-2 rounded-full px-8 py-3 text-xs font-semibold"
                >
                  <Check className="h-3.5 w-3.5" />
                  Submit Official Entry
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
