"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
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
  ExternalLink,
  FolderKanban,
  HardDrive,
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
  meetsFullHdResolution,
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
  "Entry & Awards",
  "Photo, Proof & Gear",
  "Review & Submit",
];

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readImageDimensions(
  file: File
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const result = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(result);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function SubmitWizardContent() {
  const searchParams = useSearchParams();
  const {
    user,
    authLoading,
    schemaReady,
    competitorProfile,
    mySubmissions,
    submitEntry,
    updateEntry,
    getMyQuota,
  } = useLumina();

  const editId = searchParams.get("edit");
  const editingEntry = useMemo(
    () =>
      editId
        ? mySubmissions.find(
            (s) => s.id === editId && s.status !== "WITHDRAWN"
          ) ?? null
        : null,
    [editId, mySubmissions]
  );

  const initialTrackParam = searchParams.get("track");
  const initialCatParam = searchParams.get("category");

  const defaultTrack: CompetitionTrack =
    editingEntry?.track ??
    (initialTrackParam === "YOUNG" ? "YOUNG" : "OPEN");

  const [step, setStep] = useState(1);
  const [receipt, setReceipt] = useState<GallerySubmission | null>(null);
  const [wasEdit, setWasEdit] = useState(false);
  const [processedFile, setProcessedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [exifDetected, setExifDetected] = useState(false);
  const [hydratedEditId, setHydratedEditId] = useState<string | null>(null);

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
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const watchedDob = form1.watch("dateOfBirth");
  const watchedTrack = form1.watch("track");

  const youngEligible = watchedDob ? isEligibleForYoungTrack(watchedDob) : true;
  const trackQuota = getMyQuota(watchedTrack, undefined, editingEntry?.id);
  const lockedTrack = editingEntry?.track ?? trackQuota.lockedTrack;

  useEffect(() => {
    if (lockedTrack && watchedTrack !== lockedTrack) {
      form1.setValue("track", lockedTrack);
    }
  }, [lockedTrack, watchedTrack, form1]);

  useEffect(() => {
    if (
      watchedDob &&
      !youngEligible &&
      watchedTrack === "YOUNG" &&
      !lockedTrack
    ) {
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
      captureDatesExtra: "",
      captureLocation: "",
      skyConditions: "",
      mostPopularOptIn: false,
      isMobileCapture: false,
      astroprocessorOptIn: false,
      description: "",
    },
  });

  useEffect(() => {
    if (watchedTrack === "YOUNG") {
      form2.setValue("category", "YOUNG_GENERAL");
    } else if (form2.getValues("category") === "YOUNG_GENERAL") {
      form2.setValue(
        "category",
        OPEN_CATEGORIES.some((c) => c.id === initialCatParam)
          ? (initialCatParam as OpenCategory)
          : "DEEP_SKY"
      );
    }
  }, [watchedTrack, initialCatParam, form2]);

  const watchedCategory = form2.watch("category");
  const watchedMobileOptIn = form2.watch("isMobileCapture");
  const watchedAstroOptIn = form2.watch("astroprocessorOptIn");
  const watchedPopularOptIn = form2.watch("mostPopularOptIn");
  const catQuota = getMyQuota(watchedTrack, watchedCategory, editingEntry?.id);

  const form3 = useForm<Step3TelemetryValues>({
    resolver: zodResolver(step3TelemetrySchema),
    defaultValues: {
      processedFileName: "",
      processedFileSize: 0,
      imageWidth: 0,
      imageHeight: 0,
      rawDriveUrl: "",
      cameraModel: "",
      opticsModel: "",
      mountTracker: "",
      guideScope: "",
      guideCamera: "",
      mobileSpecs: "",
      focalLengthMm: "",
      iso: "",
      apertureF: "",
      shutterExposure: "",
      totalIntegrationTime: "",
      isStacked: false,
      lightsCount: "",
      darksCount: "",
      biasesCount: "",
      flatsCount: "",
      darkFlatsCount: "",
      processingSoftware: "",
      processingNotes: "",
    },
  });

  const watchedIsStacked = form3.watch("isStacked");

  const form4 = useForm<Step4EthicsValues>({
    resolver: zodResolver(step4EthicsSchema),
  });

  // Hydrate all fields when editing an existing entry
  useEffect(() => {
    if (!editingEntry || hydratedEditId === editingEntry.id) return;
    setHydratedEditId(editingEntry.id);
    form1.setValue("track", editingEntry.track);
    form2.reset({
      title: editingEntry.title,
      category: editingEntry.category,
      subjectTag: editingEntry.subjectTag || "Deep Sky",
      captureDate: editingEntry.captureDate,
      captureDatesExtra: editingEntry.captureDatesExtra || "",
      captureLocation: editingEntry.captureLocation,
      skyConditions: editingEntry.skyConditions || "",
      mostPopularOptIn: editingEntry.mostPopularOptIn,
      isMobileCapture: editingEntry.isMobileCapture,
      astroprocessorOptIn: editingEntry.astroprocessorOptIn,
      description: editingEntry.description,
    });
    form3.reset({
      processedFileName: "existing-entry.jpg",
      processedFileSize: editingEntry.imageFileSize || 1024 * 1024,
      imageWidth: editingEntry.imageWidth || 1920,
      imageHeight: editingEntry.imageHeight || 1080,
      rawDriveUrl: editingEntry.rawDriveUrl || "",
      cameraModel: editingEntry.cameraModel,
      opticsModel: editingEntry.opticsModel,
      mountTracker: editingEntry.mountTracker || "",
      guideScope: editingEntry.guideScope || "",
      guideCamera: editingEntry.guideCamera || "",
      mobileSpecs: editingEntry.mobileSpecs || "",
      focalLengthMm: editingEntry.focalLengthMm,
      iso: editingEntry.iso,
      apertureF: editingEntry.apertureF,
      shutterExposure: editingEntry.shutterExposure,
      totalIntegrationTime:
        editingEntry.totalIntegrationTime || editingEntry.shutterExposure,
      isStacked: editingEntry.isStacked,
      lightsCount: editingEntry.lightsCount || "",
      darksCount: editingEntry.darksCount || "",
      biasesCount: editingEntry.biasesCount || "",
      flatsCount: editingEntry.flatsCount || "",
      darkFlatsCount: editingEntry.darkFlatsCount || "",
      processingSoftware: editingEntry.processingSoftware,
      processingNotes: editingEntry.processingNotes,
    });
    if (editingEntry.imageUrl) {
      setPreviewUrl(editingEntry.imageUrl);
    }
    if (editingEntry.imageWidth && editingEntry.imageHeight) {
      setImgDims({
        width: editingEntry.imageWidth,
        height: editingEntry.imageHeight,
      });
    }
  }, [editingEntry, hydratedEditId, form1, form2, form3]);

  const handleProcessedUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessedFile(file);
    form3.setValue("processedFileName", file.name, { shouldValidate: true });
    form3.setValue("processedFileSize", file.size, { shouldValidate: true });

    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    const dims = await readImageDimensions(file);
    if (dims) {
      setImgDims(dims);
      form3.setValue("imageWidth", dims.width, { shouldValidate: true });
      form3.setValue("imageHeight", dims.height, { shouldValidate: true });
      await form3.trigger("processedFileName");
    }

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
          if (!form3.getValues("totalIntegrationTime")) {
            form3.setValue("totalIntegrationTime", exp);
          }
        }
      }
    } catch {
      // EXIF parsing optional when metadata is stripped from exported JPEG
    }
  };

  const onNext1 = form1.handleSubmit(() => setStep(2));
  const onNext2 = form2.handleSubmit(() => {
    if (catQuota.used >= catQuota.limit) {
      form2.setError("category", {
        message:
          "You have reached the entry limit for this track/category. Manage or withdraw an existing entry in My Submissions.",
      });
      return;
    }
    setStep(3);
  });

  const onNext3 = form3.handleSubmit((v3) => {
    if (!editingEntry && !processedFile) {
      form3.setError("processedFileName", {
        message: "Upload your final processed JPEG image (.jpg or .jpeg).",
      });
      return;
    }
    if (watchedMobileOptIn && (!v3.mobileSpecs || v3.mobileSpecs.trim().length < 8)) {
      form3.setError("mobileSpecs", {
        message:
          "Best Mobile Photograph opt-in requires complete mobile device specifications (model, sensor/lens, camera app/pro mode).",
      });
      return;
    }
    if (
      watchedAstroOptIn &&
      v3.processingNotes.trim().length < 60
    ) {
      form3.setError("processingNotes", {
        message:
          "Best Astroprocessor opt-in requires a comprehensive breakdown of pre-processing and post-processing steps (at least 60 characters).",
      });
      return;
    }
    setStep(4);
  });

  const onSubmitFinal = form4.handleSubmit(async () => {
    if (!editingEntry && !processedFile) {
      setSubmitError("Your final processed JPEG photograph is required.");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    setUploadProgress(5);
    setUploadStage(
      editingEntry ? "Preparing update..." : "Preparing submission..."
    );

    try {
      const v1 = form1.getValues();
      const v2 = form2.getValues();
      const v3 = form3.getValues();

      const profilePayload = {
        fullName: v1.fullName,
        dateOfBirth: v1.dateOfBirth,
        affiliation: v1.affiliation,
        whatsappPhone: v1.whatsappPhone,
        district: v1.district,
      };

      const entryPayload = {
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
        captureDatesExtra: v2.captureDatesExtra || "",
        captureLocation: v2.captureLocation,
        skyConditions: v2.skyConditions,
        mostPopularOptIn: v2.mostPopularOptIn,
        isMobileCapture: v2.isMobileCapture,
        astroprocessorOptIn: v2.astroprocessorOptIn,
        rawDriveUrl: v3.rawDriveUrl.trim(),
        cameraModel: v3.cameraModel,
        opticsModel: v3.opticsModel,
        focalLengthMm: v3.focalLengthMm,
        mountTracker: v3.mountTracker || "Fixed Tripod",
        guideScope: v3.guideScope || "",
        guideCamera: v3.guideCamera || "",
        mobileSpecs: v3.mobileSpecs || "",
        iso: v3.iso,
        shutterExposure: v3.shutterExposure,
        totalIntegrationTime: v3.totalIntegrationTime,
        apertureF: v3.apertureF,
        isStacked: v3.isStacked,
        lightsCount: v3.lightsCount || "",
        darksCount: v3.darksCount || "",
        biasesCount: v3.biasesCount || "",
        flatsCount: v3.flatsCount || "",
        darkFlatsCount: v3.darkFlatsCount || "",
        processingSoftware: v3.processingSoftware,
        processingNotes: v3.processingNotes,
      };

      const saved = editingEntry
        ? await updateEntry(editingEntry.id, {
            profile: profilePayload,
            entry: entryPayload,
            processedFile,
            imageWidth: imgDims?.width,
            imageHeight: imgDims?.height,
            onProgress: (stage, pct) => {
              setUploadStage(stage);
              setUploadProgress(pct);
            },
          })
        : await submitEntry({
            profile: profilePayload,
            entry: entryPayload,
            processedFile: processedFile!,
            imageWidth: imgDims?.width,
            imageHeight: imgDims?.height,
            onProgress: (stage, pct) => {
              setUploadStage(stage);
              setUploadProgress(pct);
            },
          });

      setWasEdit(Boolean(editingEntry));
      setReceipt(saved);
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
              Sign in or create your competitor account to submit entries, track
              category quotas, and edit submissions before December 31, 2026.
            </p>
          </div>
        </section>

        <div className="px-4 sm:px-6">
          <AuthPanel
            title="Sign In to Submit"
            subtitle="Your account links your competitor profile, competition track quota, and submission verification status."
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
            {wasEdit ? "Submission Updated" : "Submission Received"}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your photograph, metadata, and Google Drive verification link have
            been saved. Entries appear in the public gallery only after
            Organizing Committee verification.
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
              <span className="truncate pl-4 text-slate-100">
                {receipt.title}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Track</span>
              <span className="text-slate-100">
                {receipt.track === "YOUNG"
                  ? "Young Competition (Under 18)"
                  : "Open Competition"}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Raw Proof Link</span>
              <a
                href={receipt.rawDriveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-blue-300 hover:text-white"
              >
                Google Drive
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Status</span>
              <span className="text-amber-300">Pending Verification</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/submissions"
              className="cta-primary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold"
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Go to My Submissions
            </Link>
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setWasEdit(false);
                setProcessedFile(null);
                if (previewUrl && previewUrl.startsWith("blob:")) {
                  URL.revokeObjectURL(previewUrl);
                }
                setPreviewUrl(null);
                setImgDims(null);
                setExifDetected(false);
                setUploadProgress(0);
                setUploadStage("");
                setStep(2);
                form2.reset({
                  ...form2.getValues(),
                  title: "",
                  description: "",
                  captureDatesExtra: "",
                  skyConditions: "",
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

  const dimsValid = imgDims
    ? meetsFullHdResolution(imgDims.width, imgDims.height)
    : true;

  return (
    <div className="pb-16">
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
        />
        <div className="relative mx-auto max-w-[840px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            {editingEntry ? "Edit " : "Submit "}
            <span className="text-[#7E98B8]">Photograph</span>
          </h1>
          <p className="mt-2 text-sm text-[#9FB5D1]">
            Capture Window: Jan 1 – Dec 31, 2026 · Portal Closes Dec 31, 2026
            (11:59 PM SLST) ·{" "}
            <span className="font-mono text-blue-200">{user.email}</span>
          </p>
          <div className="mt-4 flex justify-center">
            <Link
              href="/submissions"
              className="glass-capsule inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-blue-200 transition-colors hover:border-blue-300/40 hover:text-white"
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Manage My Submissions &amp; Category Quotas
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[840px] px-4 sm:px-6">
        {editingEntry && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-blue-300/30 bg-blue-500/10 p-4 text-xs text-blue-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
            <div>
              <p className="font-semibold text-white">
                Editing Entry {editingEntry.entryCode} — {editingEntry.title}
              </p>
              <p className="mt-1 text-blue-100/80">
                You may update metadata, change your Open category (subject to
                quota), update your Google Drive proof link, or upload a
                replacement JPEG. Saving changes moves the entry back to{" "}
                <strong className="text-white">Pending Verification</strong> for
                committee review.
              </p>
            </div>
          </div>
        )}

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
                  1. Competitor Registration &amp; Competition Track
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Full Name (Sri Lankan Citizen)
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
                      Contact / WhatsApp Phone Number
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
                      School / Astronomy Society / Independent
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

                {/* Competition Track Selection */}
                <div className="border-t border-blue-200/15 pt-6">
                  <label className="block text-xs font-medium text-slate-300">
                    Competition Track (Each competitor may enter only 1 track)
                  </label>
                  {lockedTrack && (
                    <p className="mt-1 text-xs text-blue-300">
                      Your account is locked to the{" "}
                      {lockedTrack === "YOUNG"
                        ? "Young Competition (Under 18)"
                        : "Open Competition"}{" "}
                      based on your active submissions.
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
                        Young Competition (Under 18)
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Age ≤ 18 as of Dec 31, 2026 · Single judging pool · Max
                        5 entries total
                      </p>
                      {watchedDob && !youngEligible && (
                        <p className="mt-2 text-[11px] text-amber-300">
                          DOB indicates age over 18 as of December 31, 2026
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
                        All ages · 4 categories · Max 3 per category (12 total)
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
                    2. Entry Metadata &amp; Special Awards
                  </h2>
                  <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1 font-mono text-xs tabular-nums text-blue-200">
                    {watchedTrack === "YOUNG"
                      ? `Young Pool: ${catQuota.used} / ${catQuota.limit} used`
                      : `Category: ${catQuota.used} / ${catQuota.limit} used · Open Total: ${trackQuota.used} / ${trackQuota.limit}`}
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
                        {OPEN_CATEGORIES.map((cat) => {
                          const q = getMyQuota(
                            "OPEN",
                            cat.id,
                            editingEntry?.id
                          );
                          return (
                            <option
                              key={cat.id}
                              value={cat.id}
                              className="bg-[#001845]"
                            >
                              {cat.name} ({q.used}/{q.limit})
                            </option>
                          );
                        })}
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
                        Subject Focus (Young Single Judging Pool)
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
                      Primary Capture Date (Jan 1 – Dec 31, 2026)
                    </label>
                    <input
                      type="date"
                      min="2026-01-01"
                      max="2026-12-31"
                      {...form2.register("captureDate")}
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.captureDate && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.captureDate.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Additional Capture Dates (Optional — Multi-Night Sessions)
                    </label>
                    <input
                      {...form2.register("captureDatesExtra")}
                      placeholder="e.g., Aug 12 – Aug 14, 2026"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Shooting Location
                    </label>
                    <input
                      {...form2.register("captureLocation")}
                      placeholder="City, observatory, or dark-sky site in Sri Lanka"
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
                      Sky Conditions During Session
                    </label>
                    <input
                      {...form2.register("skyConditions")}
                      placeholder="e.g., Bortle 4, clear transparency, steady seeing, 8% waxing crescent moon"
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.skyConditions && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.skyConditions.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Subject Description &amp; Astronomical Context
                    </label>
                    <textarea
                      rows={3}
                      {...form2.register("description")}
                      placeholder="Describe the celestial subject, rarity or timing, and composition."
                      className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                    />
                    {form2.formState.errors.description && (
                      <p className="mt-1 text-xs text-red-300">
                        {form2.formState.errors.description.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* 3 Special Award Opt-Ins */}
                <div className="border-t border-blue-200/15 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                    Special Awards Opt-In (Optional)
                  </p>
                  <p className="mt-1 text-xs text-[#9FB5D1]">
                    Select any Special Awards you want this photograph to be
                    considered for.
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="glass-subtle flex cursor-pointer items-start gap-3 rounded-xl p-4 text-xs text-slate-300 transition-colors hover:border-blue-300/30">
                      <input
                        type="checkbox"
                        {...form2.register("mostPopularOptIn")}
                        className="mt-0.5 rounded border-blue-300/45 bg-transparent"
                      />
                      <span>
                        <strong className="block text-slate-100">
                          Most Popular Photograph
                        </strong>
                        Allow SEDS Juniors to publish on official social media
                        for public voting (Jan 4–8, 2027).
                      </span>
                    </label>

                    <label className="glass-subtle flex cursor-pointer items-start gap-3 rounded-xl p-4 text-xs text-slate-300 transition-colors hover:border-blue-300/30">
                      <input
                        type="checkbox"
                        {...form2.register("isMobileCapture")}
                        className="mt-0.5 rounded border-blue-300/45 bg-transparent"
                      />
                      <span>
                        <strong className="block text-slate-100">
                          Best Mobile Photograph
                        </strong>
                        Captured exclusively on a smartphone (complete mobile
                        specs required in Step 3).
                      </span>
                    </label>

                    <label className="glass-subtle flex cursor-pointer items-start gap-3 rounded-xl p-4 text-xs text-slate-300 transition-colors hover:border-blue-300/30">
                      <input
                        type="checkbox"
                        {...form2.register("astroprocessorOptIn")}
                        className="mt-0.5 rounded border-blue-300/45 bg-transparent"
                      />
                      <span>
                        <strong className="block text-slate-100">
                          Best Astroprocessor
                        </strong>
                        Evaluate pre- and post-processing mastery (detailed
                        workflow required in Step 3).
                      </span>
                    </label>
                  </div>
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
                    3. Final JPEG, Raw Proof &amp; Technical Details
                  </h2>
                  {exifDetected && (
                    <span className="text-xs text-emerald-300">
                      EXIF prefilled from JPEG
                    </span>
                  )}
                </div>

                {/* Final JPEG Upload + Google Drive Raw Verification Link */}
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="glass-subtle flex cursor-pointer flex-col justify-between rounded-2xl border-dashed p-5 transition-colors hover:border-blue-300/45">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <Upload className="h-4 w-4 text-blue-300" />
                        {editingEntry
                          ? "Final JPEG (Upload to Replace)"
                          : "Final Processed JPEG"}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        .jpg or .jpeg (sRGB) · Min Full HD (1920 × 1080) · Max 4
                        MB · No watermarks or borders
                      </p>
                    </div>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,image/jpeg"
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
                    <div className="mt-3 space-y-1">
                      <p className="truncate font-mono text-xs text-blue-200">
                        {processedFile
                          ? `${processedFile.name} (${formatBytes(processedFile.size)})`
                          : editingEntry
                          ? "Keeping current JPEG (click to replace)"
                          : "Select .jpg / .jpeg file..."}
                      </p>
                      {imgDims && (
                        <p
                          className={`font-mono text-[11px] ${
                            dimsValid ? "text-emerald-300" : "text-red-300"
                          }`}
                        >
                          {imgDims.width} × {imgDims.height} px{" "}
                          {dimsValid ? "· Full HD OK" : "· Below 1920 × 1080"}
                        </p>
                      )}
                    </div>
                    {(form3.formState.errors.processedFileName ||
                      form3.formState.errors.processedFileSize) && (
                      <p className="mt-1.5 text-xs text-red-300">
                        {form3.formState.errors.processedFileName?.message ||
                          form3.formState.errors.processedFileSize?.message}
                      </p>
                    )}
                  </label>

                  <div className="glass-subtle flex flex-col justify-between rounded-2xl p-5">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <HardDrive className="h-4 w-4 text-blue-300" />
                        Google Drive Raw Verification Link
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Set sharing to{" "}
                        <strong className="text-slate-200">
                          &ldquo;Anyone with the link can view&rdquo;
                        </strong>
                        . Kept strictly private for committee verification.
                      </p>

                      <input
                        type="url"
                        {...form3.register("rawDriveUrl")}
                        placeholder="https://drive.google.com/drive/folders/..."
                        className="mt-3 w-full rounded-xl border border-blue-200/20 bg-[#001233]/90 px-3.5 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-300/55 focus:outline-none"
                      />
                      {form3.formState.errors.rawDriveUrl && (
                        <p className="mt-1.5 text-xs text-red-300">
                          {form3.formState.errors.rawDriveUrl.message}
                        </p>
                      )}
                    </div>

                    <ul className="mt-4 space-y-1.5 border-t border-blue-200/10 pt-3 text-[11px] leading-relaxed text-[#9FB5D1]">
                      <li>
                        • Stacked: original unedited subframes (Lights &amp;
                        calibration frames)
                      </li>
                      <li>
                        • Single exposure: unedited RAW or straight-out-of-camera
                        original
                      </li>
                      <li>
                        • Include setup photo on location or processing workflow
                        screenshots
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Equipment */}
                <div className="border-t border-blue-200/15 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                    Equipment Used
                  </h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Camera / Mobile Phone Model
                      </label>
                      <input
                        {...form3.register("cameraModel")}
                        placeholder="e.g., Canon EOS Ra or Samsung S24 Ultra"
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
                        Optical Tube Assembly (OTA) or Lens
                      </label>
                      <input
                        {...form3.register("opticsModel")}
                        placeholder="e.g., William Optics Z73 or Built-in 24mm f/1.7"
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
                        Mount / Tracker (If applicable)
                      </label>
                      <input
                        {...form3.register("mountTracker")}
                        placeholder="e.g., Sky-Watcher Star Adventurer GTi or Fixed Tripod"
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Guide Scope (Optional)
                        </label>
                        <input
                          {...form3.register("guideScope")}
                          placeholder="e.g., 30mm f/4"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-slate-100 focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Guide Camera (Optional)
                        </label>
                        <input
                          {...form3.register("guideCamera")}
                          placeholder="e.g., ASI120MM Mini"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-3.5 py-2.5 font-mono text-xs text-slate-100 focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>
                    </div>

                    {watchedMobileOptIn && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-blue-200">
                          Complete Mobile Device Specifications (Required for
                          Best Mobile Photograph)
                        </label>
                        <input
                          {...form3.register("mobileSpecs")}
                          placeholder="Phone model, main/telephoto sensor, Pro/Expert RAW app, tripod/clip-on lens used"
                          className="glass-subtle mt-1.5 w-full rounded-xl border-blue-300/40 px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/70 focus:outline-none"
                        />
                        {form3.formState.errors.mobileSpecs && (
                          <p className="mt-1 text-xs text-red-300">
                            {form3.formState.errors.mobileSpecs.message}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Acquisition Settings */}
                <div className="border-t border-blue-200/15 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                    Acquisition Settings
                  </h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-3">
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
                        ISO Speed or Gain
                      </label>
                      <input
                        {...form3.register("iso")}
                        placeholder="e.g., ISO 1600 or Gain 100"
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
                        Single-Frame Exposure
                      </label>
                      <input
                        {...form3.register("shutterExposure")}
                        placeholder="e.g., 120s or 15s"
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      />
                      {form3.formState.errors.shutterExposure && (
                        <p className="mt-1 text-xs text-red-300">
                          {form3.formState.errors.shutterExposure.message}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-300">
                        Total Integration Time
                      </label>
                      <input
                        {...form3.register("totalIntegrationTime")}
                        placeholder="e.g., 2h 40m (80 × 120s) or 15s single exposure"
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      />
                      {form3.formState.errors.totalIntegrationTime && (
                        <p className="mt-1 text-xs text-red-300">
                          {form3.formState.errors.totalIntegrationTime.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stacking Subframe Counts */}
                <div className="border-t border-blue-200/15 pt-5">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-200">
                    <input
                      type="checkbox"
                      {...form3.register("isStacked")}
                      className="rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      Stacking was performed (specify Lights &amp; Calibration
                      frame counts)
                    </span>
                  </label>

                  {watchedIsStacked && (
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-300">
                          Lights *
                        </label>
                        <input
                          {...form3.register("lightsCount")}
                          placeholder="e.g., 80"
                          className="glass-subtle mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 focus:outline-none"
                        />
                        {form3.formState.errors.lightsCount && (
                          <p className="mt-1 text-[11px] text-red-300">
                            {form3.formState.errors.lightsCount.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-300">
                          Darks
                        </label>
                        <input
                          {...form3.register("darksCount")}
                          placeholder="e.g., 20"
                          className="glass-subtle mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-300">
                          Biases
                        </label>
                        <input
                          {...form3.register("biasesCount")}
                          placeholder="e.g., 30"
                          className="glass-subtle mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-300">
                          Flats
                        </label>
                        <input
                          {...form3.register("flatsCount")}
                          placeholder="e.g., 25"
                          className="glass-subtle mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-300">
                          Dark Flats
                        </label>
                        <input
                          {...form3.register("darkFlatsCount")}
                          placeholder="e.g., 25"
                          className="glass-subtle mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-100 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Processing Workflow */}
                <div className="border-t border-blue-200/15 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                    Image Processing Workflow
                  </h3>
                  <div className="mt-3 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Software Used (Pre-Processing &amp; Post-Processing)
                      </label>
                      <input
                        {...form3.register("processingSoftware")}
                        placeholder="e.g., Siril, DeepSkyStacker, GraXpert, Adobe Photoshop / Lightroom"
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      />
                      {form3.formState.errors.processingSoftware && (
                        <p className="mt-1 text-xs text-red-300">
                          {form3.formState.errors.processingSoftware.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300">
                        Complete Processing Workflow Breakdown{" "}
                        {watchedAstroOptIn && (
                          <span className="text-blue-300">
                            (Comprehensive detail required for Best
                            Astroprocessor)
                          </span>
                        )}
                      </label>
                      <textarea
                        rows={4}
                        {...form3.register("processingNotes")}
                        placeholder="Detail calibration, stacking, background extraction, color calibration, stretching, star reduction, and final adjustments."
                        className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                      />
                      {form3.formState.errors.processingNotes && (
                        <p className="mt-1 text-xs text-red-300">
                          {form3.formState.errors.processingNotes.message}
                        </p>
                      )}
                    </div>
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
                  4. Final Review &amp; Authenticity Declaration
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
                    <span className="text-[#7E98B8]">Track &amp; Category</span>
                    <p className="mt-0.5 font-medium text-white">
                      {form1.getValues("track")} · {form2.getValues("category")}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7E98B8]">Final JPEG</span>
                    <p className="mt-0.5 truncate font-mono text-blue-200">
                      {processedFile
                        ? `${processedFile.name} (${formatBytes(processedFile.size)})`
                        : "Keeping existing uploaded JPEG"}
                      {imgDims ? ` · ${imgDims.width}×${imgDims.height}` : ""}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#7E98B8]">
                      Google Drive Raw Proof
                    </span>
                    <p className="mt-0.5 truncate font-mono text-blue-200">
                      {form3.getValues("rawDriveUrl")}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[#7E98B8]">
                      Special Award Opt-Ins
                    </span>
                    <p className="mt-0.5 text-slate-200">
                      {[
                        watchedPopularOptIn && "Most Popular Photograph",
                        watchedMobileOptIn && "Best Mobile Photograph",
                        watchedAstroOptIn && "Best Astroprocessor of the Year",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "None selected"}
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsOriginalAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I confirm this photograph was captured between January 1
                      and December 31, 2026 using equipment directly operated by
                      me, with zero remote observatory, public archive, or
                      third-party data.
                    </span>
                  </label>
                  {form4.formState.errors.ethicsOriginalAck && (
                    <p className="text-xs text-red-300">
                      {form4.formState.errors.ethicsOriginalAck.message}
                    </p>
                  )}

                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsNoAiAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I confirm zero AI generation, AI upscaling, or AI
                      detail-reconstruction, zero sky replacements or pasted
                      celestial objects, and zero watermarks, timestamps,
                      borders, or text overlays.
                    </span>
                  </label>
                  {form4.formState.errors.ethicsNoAiAck && (
                    <p className="text-xs text-red-300">
                      {form4.formState.errors.ethicsNoAiAck.message}
                    </p>
                  )}

                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsDriveAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I confirm my Google Drive verification link is set to
                      &ldquo;Anyone with the link can view&rdquo; and includes
                      original unedited raw/subframe files plus a setup photo or
                      workflow screenshots.
                    </span>
                  </label>
                  {form4.formState.errors.ethicsDriveAck && (
                    <p className="text-xs text-red-300">
                      {form4.formState.errors.ethicsDriveAck.message}
                    </p>
                  )}

                  <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      {...form4.register("ethicsLicenseAck")}
                      className="mt-1 rounded border-blue-300/45 bg-transparent"
                    />
                    <span>
                      I retain full copyright at all times and grant SEDS
                      Juniors non-exclusive permission to display my photograph
                      with photographer credit on official channels
                      {watchedPopularOptIn
                        ? ", including publishing on official SEDS Juniors social media for Most Popular Photograph public voting"
                        : ""}
                      .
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
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        {editingEntry
                          ? "Save Updated Entry"
                          : "Submit Official Entry"}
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
        <div className="mx-auto max-w-[840px] px-4 py-20 text-sm text-slate-400">
          Loading submission portal...
        </div>
      }
    >
      <SubmitWizardContent />
    </Suspense>
  );
}
