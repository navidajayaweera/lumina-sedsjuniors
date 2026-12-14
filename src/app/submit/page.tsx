"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { safeExternalUrl } from "@/lib/env";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  HardDrive,
  Heart,
  Image as ImageIcon,
  Info,
  Loader2,
  Lock,
  Pencil,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Telescope,
  Upload,
  User as UserIcon,
  Users,
} from "lucide-react";
import {
  OPEN_CATEGORIES,
  SPECIAL_OPEN_AWARDS,
  SRI_LANKA_DISTRICTS,
  type CompetitionTrack,
  type OpenCategory,
  type SubmissionCategory,
} from "@/lib/competition/constants";
import { getCompetitionPhase } from "@/lib/competition/phase";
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
import { OFFICIAL_EMAIL } from "@/lib/competition/constants";
import { GENERIC_CONTACT_ERROR, toUserErrorMessage } from "@/lib/userErrors";
import type { GallerySubmission } from "@/lib/data/types";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";
import { AutoExpandTextarea } from "@/components/ui/AutoExpandTextarea";
import { GlassSelect } from "@/components/ui/GlassSelect";
import {
  CaptureDatePicker,
  formatCaptureDateLabel,
  parseEndDateFromExtra,
} from "@/components/ui/CaptureDatePicker";

const DISTRICT_OPTIONS = SRI_LANKA_DISTRICTS.map((d) => ({
  value: d,
  label: d,
}));

const ADMIN_OVERRIDE_STORAGE_KEY = "lumina_admin_validation_override";

const STEP_META = [
  { id: 1, title: "General Details", short: "Details", icon: UserIcon },
  { id: 2, title: "Entry Details", short: "Entry", icon: FileText },
  { id: 3, title: "Photo & Technical", short: "Photo", icon: Camera },
  { id: 4, title: "Review & Submit", short: "Review", icon: CheckCircle2 },
] as const;

const AWARD_CARDS = [
  {
    field: "mostPopularOptIn" as const,
    id: "MOST_POPULAR",
    icon: Heart,
    title: SPECIAL_OPEN_AWARDS[0].title,
    description: SPECIAL_OPEN_AWARDS[0].detail,
    requirement: "Through public voting",
  },
  {
    field: "isMobileCapture" as const,
    id: "BEST_MOBILE",
    icon: Smartphone,
    title: SPECIAL_OPEN_AWARDS[1].title,
    description: SPECIAL_OPEN_AWARDS[1].detail,
    requirement: "Mobile phone astrophotography",
  },
  {
    field: "astroprocessorOptIn" as const,
    id: "BEST_ASTROPROCESSOR",
    icon: SlidersHorizontal,
    title: SPECIAL_OPEN_AWARDS[2].title,
    description: SPECIAL_OPEN_AWARDS[2].detail,
    requirement: "Requires processing details",
  },
] as const;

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

async function convertFileToJpegForTesting(file: File): Promise<File> {
  if (
    (file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name)) &&
    file.size <= 4 * 1024 * 1024
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 2400;
      const scale = Math.min(
        1,
        maxDim / Math.max(img.naturalWidth, img.naturalHeight)
      );
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "") || "test-upload";
          resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

function ReviewRow({
  label,
  value,
  mono = false,
  fullWidth = false,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <div className={fullWidth ? "sm:col-span-2" : undefined}>
      <dt className="text-[11px] font-medium uppercase tracking-wider text-[#7E98B8]">
        {label}
      </dt>
      <dd
        className={`mt-1 whitespace-pre-wrap break-words text-sm text-slate-100 ${mono ? "font-mono text-xs text-blue-100" : ""
          }`}
      >
        {value && value.trim() ? value : "—"}
      </dd>
    </div>
  );
}

function SubmitWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    userRole,
    assignedTrack,
    authLoading,
    dataLoading,
    serviceUnavailable,
    competitorProfile,
    mySubmissions,
    phaseOverride,
    lockAccountTrack,
    submitEntry,
    updateEntry,
    refreshData,
    getMyQuota,
  } = useLumina();

  const [isAdminSession, setIsAdminSession] = useState(false);
  const [adminBypass, setAdminBypass] = useState(false);
  const [adminPreviewTrack, setAdminPreviewTrack] =
    useState<CompetitionTrack | null>(null);
  const [lockingTrack, setLockingTrack] = useState<CompetitionTrack | null>(
    null
  );
  const [trackLockError, setTrackLockError] = useState<string | null>(null);

  const wizardTopRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      const queryStr = searchParams.toString();
      const redirectTarget = queryStr ? `/submit?${queryStr}` : "/submit";
      router.replace(`/login?next=${encodeURIComponent(redirectTarget)}`);
    }
  }, [authLoading, user, searchParams, router]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const authed = Boolean(data.authenticated) || userRole === "admin";
        setIsAdminSession(authed);
        if (authed && typeof window !== "undefined") {
          setAdminBypass(
            window.localStorage.getItem(ADMIN_OVERRIDE_STORAGE_KEY) === "true"
          );
        }
      })
      .catch(() => {
        if (active && userRole === "admin") setIsAdminSession(true);
      });
    return () => {
      active = false;
    };
  }, [userRole]);

  const toggleAdminBypass = () => {
    const next = !adminBypass;
    setAdminBypass(next);
    if (!next) setAdminPreviewTrack(null);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_OVERRIDE_STORAGE_KEY, String(next));
    }
  };

  const phaseInfo = getCompetitionPhase(new Date(), phaseOverride);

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

  const effectiveTrack: CompetitionTrack | null = useMemo(() => {
    if (editingEntry?.track) return editingEntry.track;
    if (isAdminSession && adminBypass && adminPreviewTrack) {
      return adminPreviewTrack;
    }
    if (assignedTrack) return assignedTrack;
    if (isAdminSession && adminBypass) {
      return initialTrackParam === "YOUNG" ? "YOUNG" : "OPEN";
    }
    return null;
  }, [
    editingEntry,
    isAdminSession,
    adminBypass,
    adminPreviewTrack,
    assignedTrack,
    initialTrackParam,
  ]);

  const activeTrack: CompetitionTrack = effectiveTrack ?? "OPEN";

  const [step, setStep] = useState(1);
  const [maxStepReached, setMaxStepReached] = useState(1);
  const [receipt, setReceipt] = useState<GallerySubmission | null>(null);
  const [wasEdit, setWasEdit] = useState(false);
  const [processedFile, setProcessedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [imgDims, setImgDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [hydratedEditId, setHydratedEditId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const goToStep = (nextStep: number) => {
    setStep(nextStep);
    setMaxStepReached((prev) => Math.max(prev, nextStep));
    wizardTopRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const form1 = useForm<Step1CompetitorValues>({
    resolver: zodResolver(step1CompetitorSchema),
    defaultValues: {
      fullName: "",
      dateOfBirth: "",
      affiliation: "",
      whatsappPhone: "",
      email: "",
      district: "Colombo",
      nicNumber: "",
      track: activeTrack,
    },
  });

  useEffect(() => {
    if (effectiveTrack) {
      form1.setValue("track", effectiveTrack);
    }
  }, [effectiveTrack, form1]);

  useEffect(() => {
    const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
    if (user?.email) {
      form1.setValue("email", user.email);
    }
    if (competitorProfile) {
      form1.setValue("fullName", competitorProfile.fullName);
      form1.setValue("dateOfBirth", competitorProfile.dateOfBirth);
      form1.setValue("affiliation", competitorProfile.affiliation ?? "");
      form1.setValue("whatsappPhone", competitorProfile.whatsappPhone);
      form1.setValue("district", competitorProfile.district || "Colombo");
      if (competitorProfile.nicNumber) {
        form1.setValue("nicNumber", competitorProfile.nicNumber);
      }
    } else if (user) {
      if (typeof meta.full_name === "string" && meta.full_name) {
        form1.setValue("fullName", meta.full_name);
      }
      if (typeof meta.date_of_birth === "string" && meta.date_of_birth) {
        form1.setValue("dateOfBirth", meta.date_of_birth);
      }
      if (typeof meta.affiliation === "string") {
        form1.setValue("affiliation", meta.affiliation);
      }
      if (typeof meta.whatsapp_phone === "string" && meta.whatsapp_phone) {
        form1.setValue("whatsappPhone", meta.whatsapp_phone);
      }
      if (typeof meta.district === "string" && meta.district) {
        form1.setValue("district", meta.district);
      }
    }
  }, [user, competitorProfile, form1]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const watchedDistrict = form1.watch("district");

  const trackQuota = getMyQuota(activeTrack, undefined, editingEntry?.id);
  const allSlotsUsed =
    !editingEntry && !adminBypass && trackQuota.used >= trackQuota.limit;

  const firstAvailableOpenCategory: OpenCategory = useMemo(() => {
    if (
      initialCatParam &&
      OPEN_CATEGORIES.some((c) => c.id === initialCatParam)
    ) {
      const q = getMyQuota(
        "OPEN",
        initialCatParam as OpenCategory,
        editingEntry?.id
      );
      if (adminBypass || q.used < q.limit) {
        return initialCatParam as OpenCategory;
      }
    }
    const open = OPEN_CATEGORIES.find((c) => {
      const q = getMyQuota("OPEN", c.id, editingEntry?.id);
      return q.used < q.limit;
    });
    return open?.id ?? "DEEP_SKY";
  }, [initialCatParam, getMyQuota, editingEntry?.id, adminBypass]);

  const defaultCategory: SubmissionCategory =
    activeTrack === "YOUNG" ? "YOUNG_GENERAL" : firstAvailableOpenCategory;

  const form2 = useForm<Step2EntryValues>({
    resolver: zodResolver(step2EntrySchema),
    defaultValues: {
      title: "",
      category: defaultCategory,
      subjectTag: activeTrack === "YOUNG" ? "Young General" : "Deep Sky",
      captureDate: "",
      captureEndDate: "",
      captureLocation: "",
      skyConditions: "",
      description: "",
    },
  });

  useEffect(() => {
    if (activeTrack === "YOUNG") {
      form2.setValue("category", "YOUNG_GENERAL");
      form2.setValue("subjectTag", "Young General");
    } else {
      const current = form2.getValues("category");
      const currentFull =
        !adminBypass &&
        current !== "YOUNG_GENERAL" &&
        getMyQuota("OPEN", current, editingEntry?.id).used >=
        getMyQuota("OPEN", current, editingEntry?.id).limit;
      if (current === "YOUNG_GENERAL" || currentFull) {
        form2.setValue("category", firstAvailableOpenCategory);
      }
    }
  }, [
    activeTrack,
    firstAvailableOpenCategory,
    adminBypass,
    getMyQuota,
    editingEntry?.id,
    form2,
  ]);

  const watchedCategory = form2.watch("category");
  const watchedCaptureDate = form2.watch("captureDate");
  const watchedCaptureEndDate = form2.watch("captureEndDate");
  const watchedDescription = form2.watch("description");
  const catQuota = getMyQuota(activeTrack, watchedCategory, editingEntry?.id);

  const form3 = useForm<Step3TelemetryValues>({
    resolver: zodResolver(step3TelemetrySchema),
    defaultValues: {
      processedFileName: "",
      processedFileSize: 0,
      imageWidth: 0,
      imageHeight: 0,
      rawDriveUrl: "",
      cameraModel: "",
      otherEquipment: "",
      acquisitionSettings: "",
      specialMethods: "",
      processingSoftware: "",
      processingNotes: "",
    },
  });

  const watchedOtherEquipment = form3.watch("otherEquipment");
  const watchedAcquisitionSettings = form3.watch("acquisitionSettings");
  const watchedSpecialMethods = form3.watch("specialMethods");
  const watchedProcessingSoftware = form3.watch("processingSoftware");
  const watchedProcessingNotes = form3.watch("processingNotes");

  const form4 = useForm<Step4EthicsValues>({
    resolver: zodResolver(step4EthicsSchema),
    defaultValues: {
      mostPopularOptIn: false,
      isMobileCapture: false,
      astroprocessorOptIn: false,
      mobileSpecs: "",
    },
  });

  const watchedPopularOptIn = form4.watch("mostPopularOptIn");
  const watchedMobileOptIn = form4.watch("isMobileCapture");
  const watchedAstroOptIn = form4.watch("astroprocessorOptIn");
  const watchedOriginalAck = form4.watch("ethicsOriginalAck");
  const watchedNoAiAck = form4.watch("ethicsNoAiAck");
  const watchedDriveAck = form4.watch("ethicsDriveAck");
  const watchedLicenseAck = form4.watch("ethicsLicenseAck");

  const allDeclarationsChecked = Boolean(
    watchedOriginalAck &&
    watchedNoAiAck &&
    watchedDriveAck &&
    watchedLicenseAck
  );

  const hasProcessingDetails = Boolean(
    watchedProcessingSoftware?.trim() || watchedProcessingNotes?.trim()
  );

  useEffect(() => {
    if (!editingEntry || hydratedEditId === editingEntry.id) return;
    setHydratedEditId(editingEntry.id);
    form1.setValue("track", editingEntry.track);
    form2.reset({
      title: editingEntry.title,
      category: editingEntry.category,
      subjectTag:
        editingEntry.track === "YOUNG"
          ? "Young General"
          : editingEntry.subjectTag || "Deep Sky",
      captureDate: editingEntry.captureDate,
      captureEndDate: parseEndDateFromExtra(editingEntry.captureDatesExtra),
      captureLocation: editingEntry.captureLocation,
      skyConditions: editingEntry.skyConditions || "",
      description: editingEntry.description,
    });

    form3.reset({
      processedFileName: "existing-entry.jpg",
      processedFileSize: editingEntry.imageFileSize || 1024 * 1024,
      imageWidth: editingEntry.imageWidth || 1920,
      imageHeight: editingEntry.imageHeight || 1080,
      rawDriveUrl: editingEntry.rawDriveUrl || "",
      cameraModel: editingEntry.cameraModel,
      otherEquipment: editingEntry.opticsModel || "",
      acquisitionSettings: editingEntry.shutterExposure || "",
      specialMethods: editingEntry.mountTracker || "",
      processingSoftware: editingEntry.processingSoftware || "",
      processingNotes: editingEntry.processingNotes || "",
    });

    form4.reset({
      mostPopularOptIn: editingEntry.mostPopularOptIn,
      isMobileCapture: editingEntry.isMobileCapture,
      astroprocessorOptIn: editingEntry.astroprocessorOptIn,
      mobileSpecs: editingEntry.mobileSpecs || "",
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
    setMaxStepReached(4);
  }, [editingEntry, hydratedEditId, form1, form2, form3, form4]);

  const processSelectedFile = async (file: File) => {
    setProcessedFile(file);
    form3.setValue("processedFileName", file.name, {
      shouldValidate: !adminBypass,
    });
    form3.setValue("processedFileSize", file.size, {
      shouldValidate: !adminBypass,
    });

    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    const dims = await readImageDimensions(file);
    if (dims) {
      setImgDims(dims);
      form3.setValue("imageWidth", dims.width, {
        shouldValidate: !adminBypass,
      });
      form3.setValue("imageHeight", dims.height, {
        shouldValidate: !adminBypass,
      });
      if (!adminBypass) {
        await form3.trigger("processedFileName");
      }
    }

    // Silently prefill camera & acquisition settings if EXIF metadata exists; no warnings if absent
    try {
      const { default: exifr } = await import("exifr");
      const exif = await exifr.parse(file);
      if (exif && typeof exif === "object") {
        const make = typeof exif.Make === "string" ? exif.Make.trim() : "";
        const model = typeof exif.Model === "string" ? exif.Model.trim() : "";
        const cameraText =
          model && make && !model.toLowerCase().startsWith(make.toLowerCase())
            ? `${make} ${model}`
            : model || make;

        if (cameraText && !form3.getValues("cameraModel").trim()) {
          form3.setValue("cameraModel", cameraText);
        }

        if (!form3.getValues("acquisitionSettings").trim()) {
          const acqBits: string[] = [];
          if (typeof exif.FocalLength === "number" && exif.FocalLength > 0) {
            acqBits.push(`${Math.round(exif.FocalLength)} mm`);
          }
          if (typeof exif.FNumber === "number" && exif.FNumber > 0) {
            acqBits.push(`f/${exif.FNumber}`);
          }
          if (typeof exif.ISO === "number" && exif.ISO > 0) {
            acqBits.push(`ISO ${exif.ISO}`);
          }
          if (typeof exif.ExposureTime === "number" && exif.ExposureTime > 0) {
            const exp =
              exif.ExposureTime < 1
                ? `1/${Math.round(1 / exif.ExposureTime)}s`
                : `${exif.ExposureTime}s`;
            acqBits.push(exp);
          }
          if (acqBits.length > 0) {
            form3.setValue("acquisitionSettings", acqBits.join(" · "));
          }
        }
      }
    } catch {
      // Silently ignore missing or unreadable EXIF metadata
    }
  };

  const handleProcessedUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const handleDropFile = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const onNext1 = (e: React.FormEvent) => {
    if (isAdminSession && adminBypass) {
      e.preventDefault();
      goToStep(2);
      return;
    }
    void form1.handleSubmit(() => goToStep(2))(e);
  };

  const onNext2 = (e: React.FormEvent) => {
    if (isAdminSession && adminBypass) {
      e.preventDefault();
      goToStep(3);
      return;
    }
    void form2.handleSubmit(() => {
      if (catQuota.used >= catQuota.limit) {
        form2.setError("category", {
          message:
            "You have reached the maximum entries for this category. Choose another category or manage entries in My Submissions.",
        });
        return;
      }
      goToStep(3);
    })(e);
  };

  const onNext3 = (e: React.FormEvent) => {
    if (isAdminSession && adminBypass) {
      e.preventDefault();
      goToStep(4);
      return;
    }
    void form3.handleSubmit(() => {
      if (!editingEntry && !processedFile) {
        form3.setError("processedFileName", {
          message: "Upload your final processed JPEG image (.jpg or .jpeg).",
        });
        return;
      }
      goToStep(4);
    })(e);
  };

  const executeFinalSubmission = async () => {
    const useOverride = isAdminSession && adminBypass;
    if (!editingEntry && !processedFile) {
      setSubmitError("Select an image file before submitting.");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    setUploadProgress(10);
    setUploadStage(
      editingEntry ? "Preparing update..." : "Preparing submission..."
    );

    try {
      const v1 = form1.getValues();
      const v2 = form2.getValues();
      const v3 = form3.getValues();
      const v4 = form4.getValues();

      const profilePayload = {
        fullName: v1.fullName,
        dateOfBirth: v1.dateOfBirth,
        affiliation: v1.affiliation ?? "",
        whatsappPhone: v1.whatsappPhone,
        district: v1.district,
        nicNumber:
          activeTrack === "OPEN"
            ? (v1.nicNumber ?? "").trim().toUpperCase()
            : undefined,
      };

      const captureDatesExtra =
        v2.captureEndDate && v2.captureEndDate !== v2.captureDate
          ? `${v2.captureDate} to ${v2.captureEndDate}`
          : "";

      const entryPayload = {
        track: activeTrack,
        category:
          activeTrack === "YOUNG" ? ("YOUNG_GENERAL" as const) : v2.category,
        subjectTag:
          activeTrack === "YOUNG"
            ? "Young General"
            : OPEN_CATEGORIES.find((c) => c.id === v2.category)?.shortName ||
            "Open",
        title: v2.title,
        description: v2.description,
        captureDate: v2.captureDate,
        captureDatesExtra,
        captureLocation: v2.captureLocation,
        skyConditions: v2.skyConditions,
        mostPopularOptIn: Boolean(v4.mostPopularOptIn),
        isMobileCapture: Boolean(v4.isMobileCapture),
        astroprocessorOptIn: Boolean(v4.astroprocessorOptIn),
        rawDriveUrl: v3.rawDriveUrl.trim(),
        cameraModel: v3.cameraModel.trim(),
        opticsModel: (v3.otherEquipment ?? "").trim(),
        mountTracker: (v3.specialMethods ?? "").trim(),
        mobileSpecs: (v4.mobileSpecs ?? "").trim(),
        shutterExposure: v3.acquisitionSettings.trim(),
        processingSoftware: (v3.processingSoftware ?? "").trim(),
        processingNotes: (v3.processingNotes ?? "").trim(),
      };

      if (useOverride) {
        setUploadStage("Submitting with Admin Validation Override...");
        setUploadProgress(40);
        const fd = new FormData();
        fd.append(
          "payload",
          JSON.stringify({
            submissionId: editingEntry?.id ?? null,
            profile: profilePayload,
            entry: entryPayload,
            imageWidth: imgDims?.width,
            imageHeight: imgDims?.height,
          })
        );
        if (processedFile) {
          const uploadFile = await convertFileToJpegForTesting(processedFile);
          fd.append("file", uploadFile);
        }

        const res = await fetch("/api/admin/test-submit", {
          method: "POST",
          body: fd,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Admin test submission failed.");
        }
        setUploadProgress(100);
        await refreshData();
        setWasEdit(Boolean(editingEntry));
        setReceipt({
          id: data.submission.id,
          entryCode: data.submission.entryCode,
          photographerName: profilePayload.fullName || "Admin Test Competitor",
          affiliation: profilePayload.affiliation || "",
          district: profilePayload.district || "Colombo",
          track: data.submission.track,
          category: entryPayload.category,
          subjectTag: entryPayload.subjectTag,
          title: data.submission.title,
          description: entryPayload.description,
          captureDate: entryPayload.captureDate || "2026-12-15",
          captureDatesExtra: entryPayload.captureDatesExtra,
          captureLocation: entryPayload.captureLocation || "Colombo",
          skyConditions: entryPayload.skyConditions,
          mostPopularOptIn: entryPayload.mostPopularOptIn,
          isMobileCapture: entryPayload.isMobileCapture,
          astroprocessorOptIn: entryPayload.astroprocessorOptIn,
          imageUrl: data.submission.imageUrl,
          rawDriveUrl: data.submission.rawDriveUrl,
          cameraModel: entryPayload.cameraModel,
          opticsModel: entryPayload.opticsModel,
          mountTracker: entryPayload.mountTracker,
          shutterExposure: entryPayload.shutterExposure,
          processingSoftware: entryPayload.processingSoftware,
          processingNotes: entryPayload.processingNotes,
          status: "PENDING_VERIFICATION",
          votes: 0,
        });
        return;
      }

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
      setSubmitError(toUserErrorMessage(err, GENERIC_CONTACT_ERROR));
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmitFinal = (e: React.FormEvent) => {
    if (isAdminSession && adminBypass) {
      e.preventDefault();
      void executeFinalSubmission();
      return;
    }
    void form4.handleSubmit(() => void executeFinalSubmission())(e);
  };

  const handleLegacyTrackLock = async (track: CompetitionTrack) => {
    setTrackLockError(null);
    setLockingTrack(track);
    try {
      await lockAccountTrack(track);
    } catch (err) {
      setTrackLockError(toUserErrorMessage(err, GENERIC_CONTACT_ERROR));
    } finally {
      setLockingTrack(null);
    }
  };

  if (
    authLoading ||
    (user && dataLoading && !competitorProfile && !assignedTrack)
  ) {
    return (
      <div className="mx-auto flex max-w-[920px] items-center justify-center gap-2 px-4 py-28 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Checking account session...
      </div>
    );
  }

  if (!phaseInfo.submissionsAccepting && !(isAdminSession && adminBypass)) {
    return (
      <div className="pb-16">
        <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
          <div
            aria-hidden="true"
            className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
          />
          <div className="relative mx-auto max-w-[720px] text-center">
            <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Submission <span className="text-[#7E98B8]">Portal</span>
            </h1>
          </div>
        </section>

        <div className="mx-auto max-w-[640px] space-y-4 px-4 sm:px-6">
          {isAdminSession && (
            <div className="glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/30 px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-2 text-amber-200">
                <ShieldAlert className="h-4 w-4" />
                Admin Mode active — site is currently in{" "}
                <strong>{phaseInfo.label}</strong>
              </span>
              <button
                type="button"
                onClick={toggleAdminBypass}
                className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3.5 py-1.5 font-semibold text-amber-100 transition-colors hover:bg-amber-400/25"
              >
                Enable Testing Override
              </button>
            </div>
          )}

          <div className="glass rounded-3xl p-8 text-center sm:p-10">
            <Lock className="mx-auto h-9 w-9 text-blue-300" />
            <h2 className="mt-4 text-xl font-semibold text-white">
              {phaseInfo.label}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#9FB5D1]">
              {phaseInfo.headline}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href={phaseInfo.ctaHref}
                className="cta-primary inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-xs font-semibold leading-none"
              >
                {phaseInfo.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
              {user && (
                <Link
                  href="/submissions"
                  className="glass-interactive inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-medium leading-none text-white"
                >
                  <FolderKanban className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                  My Submissions
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-[920px] items-center justify-center gap-2 px-4 py-28 text-sm text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-blue-300" />
        Redirecting to sign in...
      </div>
    );
  }

  // Legacy account fallback if track was not locked at signup
  if (!effectiveTrack) {
    const legacyYoungEligible = competitorProfile?.dateOfBirth
      ? isEligibleForYoungTrack(competitorProfile.dateOfBirth)
      : true;

    return (
      <div className="pb-16">
        <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
          <div
            aria-hidden="true"
            className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
          />
          <div className="relative mx-auto max-w-[780px] text-center">
            <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Select Your <span className="text-[#7E98B8]">Track</span>
            </h1>
            <p className="mt-2 text-sm text-[#9FB5D1]">
              Logged in as:{" "}
              <span className="font-mono text-blue-200">{user.email}</span>
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-[780px] space-y-5 px-4 sm:px-6">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              <strong className="font-semibold text-white">Important:</strong>{" "}
              Once your competition track (Young or Open) is selected, you will
              not be able to change it later. Review the{" "}
              <Link
                href="/rules#tracks"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-200 underline decoration-blue-300/60 underline-offset-2 hover:text-white"
              >
                Official Rules &amp; Regulations
              </Link>{" "}
              before continuing.
            </span>
          </div>

          {trackLockError && (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {trackLockError}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="glass flex flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-white">
                  Young Competition (Under 18)
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#B8CBE3]">
                  Exclusively for under-18 Sri Lankan participants (aged 18 or
                  below as of Dec 31, 2026). Single judging pool, up to 5
                  photographs.
                </p>
              </div>
              <button
                type="button"
                disabled={!legacyYoungEligible || lockingTrack !== null}
                onClick={() => void handleLegacyTrackLock("YOUNG")}
                className="glass-interactive mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                {lockingTrack === "YOUNG" && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Continue with Young Track
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="glass flex flex-col justify-between rounded-3xl p-7">
              <div>
                <div className="icon-glass flex h-10 w-10 items-center justify-center rounded-xl text-blue-200">
                  <Users className="h-4 w-4" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-white">
                  Open Competition
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#B8CBE3]">
                  Open to all Sri Lankan citizens across 4 categories (Deep Sky,
                  Solar System, Nightscapes, People &amp; Space), up to 3
                  entries per category.
                </p>
              </div>
              <button
                type="button"
                disabled={lockingTrack !== null}
                onClick={() => void handleLegacyTrackLock("OPEN")}
                className="cta-primary mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold disabled:opacity-55"
              >
                {lockingTrack === "OPEN" && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Continue with Open Track
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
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
          className="glass rounded-3xl p-8 text-center sm:p-12"
        >
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h1 className="mt-5 text-2xl font-bold text-slate-50 sm:text-3xl">
            {wasEdit ? "Submission Updated" : "Submission Received"}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Your entry has been saved and queued for committee verification.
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
            {receipt.track === "OPEN" && (
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Category</span>
                <span className="text-slate-100">
                  {OPEN_CATEGORIES.find((c) => c.id === receipt.category)
                    ?.name ?? receipt.category}
                </span>
              </div>
            )}
            {safeExternalUrl(receipt.rawDriveUrl) && (
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Verification Link</span>
                <a
                  href={safeExternalUrl(receipt.rawDriveUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-blue-300 hover:text-white"
                >
                  Google Drive
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Status</span>
              <span className="text-amber-300">Pending Verification</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/submissions"
              className="cta-primary inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-xs font-semibold leading-none"
            >
              <FolderKanban className="h-3.5 w-3.5 shrink-0" />
              My Submissions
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
                setUploadProgress(0);
                setUploadStage("");
                setMaxStepReached(2);
                setStep(2);
                form2.reset({
                  ...form2.getValues(),
                  title: "",
                  description: "",
                  captureDate: "",
                  captureEndDate: "",
                  skyConditions: "",
                });
                form3.reset();
                form4.reset({
                  mostPopularOptIn: false,
                  isMobileCapture: false,
                  astroprocessorOptIn: false,
                  mobileSpecs: "",
                });
              }}
              className="glass-interactive inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 text-xs font-medium leading-none text-slate-200"
            >
              Submit Another
            </button>
            <Link
              href="/gallery"
              className="glass-subtle inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 text-xs font-medium leading-none text-slate-300 transition-colors hover:border-blue-300/30 hover:text-white"
            >
              Gallery
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  const dimsValid = imgDims
    ? meetsFullHdResolution(imgDims.width, imgDims.height)
    : true;

  const v1Snapshot = form1.getValues();
  const v2Snapshot = form2.getValues();
  const v3Snapshot = form3.getValues();
  const openCategoryLabel =
    OPEN_CATEGORIES.find((c) => c.id === v2Snapshot.category)?.name ??
    v2Snapshot.category;
  const formattedReviewDate = formatCaptureDateLabel(
    v2Snapshot.captureDate,
    v2Snapshot.captureEndDate
  );

  return (
    <div className="pb-16">
      {/* Clean Page Header */}
      <section className="relative -mt-20 overflow-hidden px-4 pb-8 pt-32 sm:-mt-24 sm:px-6 sm:pt-36">
        <div
          aria-hidden="true"
          className="hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-55"
        />
        <div className="relative mx-auto max-w-[920px] text-center">
          <h1 className="text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
            {editingEntry ? "Edit " : "Submit "}
            <span className="text-[#7E98B8]">Photograph</span>
          </h1>
          <p className="mt-2 text-sm text-[#9FB5D1]">
            Logged in as:{" "}
            <span className="font-mono text-blue-200">{user.email}</span>
          </p>

          {/* Primary Highlighted Track Pill */}
          <div className="mt-4 flex justify-center">
            <span className="cta-primary pointer-events-none inline-flex h-10 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-semibold leading-none">
              {activeTrack === "YOUNG" ? (
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Users className="h-3.5 w-3.5 shrink-0" />
              )}
              {activeTrack === "YOUNG"
                ? "Young Competition (Under 18)"
                : "Open Competition"}
            </span>
          </div>
        </div>
      </section>

      <div
        ref={wizardTopRef}
        className="mx-auto max-w-[920px] scroll-mt-24 px-4 sm:px-6"
      >
        {/* Admin Testing Override Bar (Visible ONLY to authenticated Admins) */}
        {isAdminSession && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs transition-colors ${adminBypass
              ? "border-amber-400/45 bg-amber-500/15 text-amber-100"
              : "glass-subtle text-[#9FB5D1]"
              }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                <strong className="text-white">Admin Testing Override:</strong>{" "}
                {adminBypass
                  ? "Validation, format, resolution & quota checks bypassed."
                  : "Standard rules validation active."}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {adminBypass && !editingEntry && (
                <div className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-[#001233]/75 p-0.5">
                  <button
                    type="button"
                    onClick={() => setAdminPreviewTrack("YOUNG")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${activeTrack === "YOUNG"
                      ? "bg-amber-400/25 text-white"
                      : "text-amber-200/70 hover:text-white"
                      }`}
                  >
                    Young Form
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPreviewTrack("OPEN")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${activeTrack === "OPEN"
                      ? "bg-amber-400/25 text-white"
                      : "text-amber-200/70 hover:text-white"
                      }`}
                  >
                    Open Form
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={toggleAdminBypass}
                className={`rounded-full border px-3.5 py-1.5 font-semibold transition-colors ${adminBypass
                  ? "border-amber-300/50 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30"
                  : "border-blue-200/20 bg-[#001845]/80 text-blue-200 hover:border-blue-300/40 hover:text-white"
                  }`}
              >
                {adminBypass ? "Override ON" : "Enable Override"}
              </button>
            </div>
          </div>
        )}

        {/* Quick Reference Section: My Submissions & Official Rules */}
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/submissions"
            className="glass-interactive flex items-center justify-between gap-4 rounded-2xl px-5 py-4"
          >
            <div className="flex items-center gap-3.5">
              <span className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-blue-200">
                <FolderKanban className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">
                  View My Submissions
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#9FB5D1]">
                  {trackQuota.used} / {trackQuota.limit} entries used
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-blue-300" />
          </Link>

          <Link
            href="/rules"
            target="_blank"
            rel="noopener noreferrer"
            className="glass-interactive flex items-center justify-between gap-4 rounded-2xl px-5 py-4"
          >
            <div className="flex items-center gap-3.5">
              <span className="icon-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-blue-200">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">
                  Refer to Official Rules
                </p>
                <p className="mt-0.5 text-xs text-[#9FB5D1]">
                  Eligibility, file specs &amp; judging guidelines
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-blue-300" />
          </Link>
        </div>

        {editingEntry && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-blue-300/25 bg-blue-500/10 p-4 text-xs text-blue-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
            <div>
              <p className="font-semibold text-white">
                Editing {editingEntry.entryCode} — {editingEntry.title}
              </p>
              <p className="mt-1 text-blue-100/80">
                Saving changes re-queues this entry for verification before it
                appears in the gallery.
              </p>
            </div>
          </div>
        )}

        {serviceUnavailable && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p>
              Something went wrong while connecting to the submission portal.
              Please try again shortly or contact the organizing team at{" "}
              <a
                href={`mailto:${OFFICIAL_EMAIL}`}
                className="font-medium text-white underline underline-offset-2"
              >
                {OFFICIAL_EMAIL}
              </a>
              .
            </p>
          </div>
        )}

        {/* Max Entries Reached Gate */}
        {allSlotsUsed ? (
          <div className="glass rounded-3xl p-8 text-center sm:p-12">
            <div className="icon-glass mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-amber-300">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h2 className="mt-5 text-2xl font-bold text-white">
              Maximum Entries Reached
            </h2>
            <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-[#B8CBE3]">
              You have already submitted all{" "}
              <strong className="font-semibold text-white">
                {trackQuota.used} / {trackQuota.limit}
              </strong>{" "}
              allocated photographs for the{" "}
              {activeTrack === "YOUNG"
                ? "Young Competition"
                : "Open Competition"}
              . To submit a different photograph, you can edit, replace, or
              withdraw one of your existing entries in My Submissions.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/submissions"
                className="cta-primary inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-xs font-semibold leading-none"
              >
                <FolderKanban className="h-4 w-4 shrink-0" />
                Manage My Submissions
              </Link>
              <Link
                href="/rules"
                target="_blank"
                rel="noopener noreferrer"
                className="glass-interactive inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-medium leading-none text-white"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-blue-300" />
                View Rules
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Stepper */}
            <nav aria-label="Submission steps" className="mt-2">
              <ol className="grid grid-cols-4 gap-2 sm:gap-4">
                {STEP_META.map((item) => {
                  const Icon = item.icon;
                  const active = step === item.id;
                  const done = step > item.id;
                  const clickable =
                    (isAdminSession && adminBypass) ||
                    item.id <= maxStepReached ||
                    done;

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={!clickable}
                        onClick={() => {
                          if (clickable) goToStep(item.id);
                        }}
                        className={`group block w-full rounded-2xl border p-3 text-left transition-all disabled:cursor-default ${active
                          ? "border-blue-300/50 bg-blue-500/15 shadow-[0_0_24px_-10px_rgba(4,102,200,0.75)]"
                          : done
                            ? "border-emerald-400/30 bg-emerald-500/10 hover:border-emerald-300/50"
                            : "glass-subtle opacity-65"
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-xl font-mono text-xs font-semibold ${active
                              ? "bg-blue-400/25 text-white"
                              : done
                                ? "bg-emerald-400/20 text-emerald-200"
                                : "bg-white/5 text-slate-400"
                              }`}
                          >
                            {done ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Icon className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="font-mono text-[10px] text-[#7E98B8]">
                            0{item.id}
                          </span>
                        </div>
                        <p
                          className={`mt-2 truncate text-xs font-semibold ${active
                            ? "text-white"
                            : done
                              ? "text-emerald-200"
                              : "text-slate-400"
                            }`}
                        >
                          <span className="hidden sm:inline">{item.title}</span>
                          <span className="sm:hidden">{item.short}</span>
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* Wizard Card */}
            <div className="glass mt-6 rounded-3xl p-6 transition-colors duration-300 hover:border-blue-300/25 sm:p-10">
              <AnimatePresence mode="wait">
                {/* STEP 1: GENERAL DETAILS */}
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
                    <div className="border-b border-blue-200/15 pb-4">
                      <h2 className="text-xl font-semibold text-white">
                        1. General Details
                      </h2>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Full Name <span className="text-blue-300">*</span>
                        </label>
                        <input
                          {...form1.register("fullName")}
                          placeholder="Your full name"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form1.formState.errors.fullName && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form1.formState.errors.fullName.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Date of Birth <span className="text-blue-300">*</span>
                        </label>
                        <input
                          type="date"
                          {...form1.register("dateOfBirth")}
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 focus:border-blue-300/55 focus:outline-none"
                        />
                        {form1.formState.errors.dateOfBirth && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form1.formState.errors.dateOfBirth.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Account Email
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
                          Contact / WhatsApp Number{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          {...form1.register("whatsappPhone")}
                          placeholder="+94 7X XXX XXXX"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form1.formState.errors.whatsappPhone && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form1.formState.errors.whatsappPhone.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          School / Astro Society / Organization
                        </label>
                        <input
                          {...form1.register("affiliation")}
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form1.formState.errors.affiliation && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form1.formState.errors.affiliation.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          District <span className="text-blue-300">*</span>
                        </label>
                        <div className="mt-1.5">
                          <GlassSelect
                            ariaLabel="District"
                            variant="field"
                            value={watchedDistrict || "Colombo"}
                            onChange={(val) =>
                              form1.setValue("district", val, {
                                shouldValidate: true,
                              })
                            }
                            options={DISTRICT_OPTIONS}
                          />
                        </div>
                      </div>

                      {/* Open Competition ONLY: NIC Number */}
                      {activeTrack === "OPEN" && (
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-300">
                            NIC Number <span className="text-blue-300">*</span>
                          </label>
                          <input
                            {...form1.register("nicNumber")}
                            placeholder="e.g., 200123456789 or 991234567V"
                            className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm uppercase text-slate-100 placeholder:normal-case placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                          />
                          {form1.formState.errors.nicNumber && (
                            <p className="mt-1 text-xs text-rose-300">
                              {form1.formState.errors.nicNumber.message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end border-t border-blue-200/10 pt-5">
                      <button
                        type="submit"
                        className="cta-primary inline-flex h-11 items-center justify-center gap-2 rounded-full px-7 text-xs font-semibold"
                      >
                        Continue to Entry Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.form>
                )}

                {/* STEP 2: ENTRY DETAILS */}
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
                    <div className="flex flex-col justify-between gap-3 border-b border-blue-200/15 pb-5 sm:flex-row sm:items-center">
                      <h2 className="text-xl font-semibold text-white">
                        2. Entry Details
                      </h2>
                      <span className="self-start rounded-full border border-blue-200/20 bg-[#001845]/80 px-3.5 py-1.5 font-mono text-xs tabular-nums text-blue-200 sm:self-auto">
                        {activeTrack === "YOUNG"
                          ? `Entries: ${catQuota.used} / ${catQuota.limit}`
                          : `Category: ${catQuota.used} / ${catQuota.limit} · Total: ${trackQuota.used} / ${trackQuota.limit}`}
                      </span>
                    </div>

                    {/* Open Category Selection (ONLY for Open Track) */}
                    {activeTrack === "OPEN" && (
                      <div className="space-y-3">
                        <label className="block text-xs font-semibold uppercase tracking-wider text-blue-300">
                          Category <span className="text-blue-200">*</span>
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {OPEN_CATEGORIES.map((cat) => {
                            const q = getMyQuota(
                              "OPEN",
                              cat.id,
                              editingEntry?.id
                            );
                            const isSelected = watchedCategory === cat.id;
                            const isFull = q.used >= q.limit && !adminBypass;

                            return (
                              <button
                                key={cat.id}
                                type="button"
                                disabled={isFull}
                                onClick={() =>
                                  form2.setValue("category", cat.id, {
                                    shouldValidate: true,
                                  })
                                }
                                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${isFull
                                  ? "cursor-not-allowed border-slate-600/30 bg-slate-900/50 opacity-45 grayscale"
                                  : isSelected
                                    ? "border-blue-300/65 bg-blue-500/15 shadow-[0_0_24px_-8px_rgba(4,102,200,0.65)]"
                                    : "glass-subtle hover:border-blue-300/30"
                                  }`}
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                      <span
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${isFull
                                          ? "border border-slate-600/30 bg-slate-800/70 text-slate-400"
                                          : "icon-glass text-blue-200"
                                          }`}
                                      >
                                        <Telescope className="h-4 w-4" />
                                      </span>
                                      <span
                                        className={`text-sm font-semibold ${isFull
                                          ? "text-slate-400"
                                          : "text-white"
                                          }`}
                                      >
                                        {cat.name}
                                      </span>
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] ${isFull
                                        ? "border-slate-500/35 bg-slate-800/80 text-slate-300"
                                        : isSelected
                                          ? "border-blue-300/50 bg-blue-400/20 text-white"
                                          : "border-blue-200/20 bg-[#001845]/80 text-blue-200"
                                        }`}
                                    >
                                      {isFull
                                        ? `Max (${q.used}/${q.limit})`
                                        : `${q.used}/${q.limit}`}
                                    </span>
                                  </div>
                                  <p
                                    className={`mt-2.5 text-xs leading-relaxed ${isFull
                                      ? "text-slate-400"
                                      : "text-[#9FB5D1]"
                                      }`}
                                  >
                                    {cat.description}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {form2.formState.errors.category && (
                          <p className="text-xs text-rose-300">
                            {form2.formState.errors.category.message}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-300">
                          Photograph Title{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          {...form2.register("title")}
                          placeholder="Enter a descriptive title for your photograph"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form2.formState.errors.title && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form2.formState.errors.title.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Capture Date / Date Range{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <CaptureDatePicker
                          startDate={watchedCaptureDate}
                          endDate={watchedCaptureEndDate}
                          allowAnyYear={adminBypass}
                          onChange={(start, end) => {
                            form2.setValue("captureDate", start, {
                              shouldValidate: true,
                            });
                            form2.setValue("captureEndDate", end, {
                              shouldValidate: true,
                            });
                          }}
                        />
                        {form2.formState.errors.captureDate && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form2.formState.errors.captureDate.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Shooting Location{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          {...form2.register("captureLocation")}
                          placeholder="City, observatory, or dark-sky site"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form2.formState.errors.captureLocation && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form2.formState.errors.captureLocation.message}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-300">
                          Sky Conditions During Session{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          {...form2.register("skyConditions")}
                          placeholder="e.g., Bortle 4, clear transparency, 8% moon"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form2.formState.errors.skyConditions && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form2.formState.errors.skyConditions.message}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-300">
                          Subject Description{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <AutoExpandTextarea
                          minRows={3}
                          maxHeightPx={280}
                          value={watchedDescription}
                          {...form2.register("description")}
                          placeholder="Describe the celestial subject, timing, and composition."
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {form2.formState.errors.description && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form2.formState.errors.description.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between border-t border-blue-200/10 pt-5">
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="glass-interactive inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-medium text-slate-200"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back
                      </button>
                      <button
                        type="submit"
                        className="cta-primary inline-flex h-11 items-center justify-center gap-2 rounded-full px-7 text-xs font-semibold"
                      >
                        Continue to Photo &amp; Technical
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.form>
                )}

                {/* STEP 3: PHOTO UPLOAD, VERIFICATION LINK & TECHNICAL DETAILS */}
                {step === 3 && (
                  <motion.form
                    key="step3"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.25, ease: FLUID_EASE }}
                    onSubmit={onNext3}
                    className="space-y-7"
                  >
                    <div className="border-b border-blue-200/15 pb-4">
                      <h2 className="text-xl font-semibold text-white">
                        3. Photo &amp; Technical Details
                      </h2>
                    </div>

                    {/* Large Full-Width Image Upload Window */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                          {editingEntry
                            ? "Final Processed Photograph"
                            : "Final Processed Photograph"}{" "}
                          <span className="text-blue-200">*</span>
                        </label>
                        <span className="font-mono text-[11px] text-[#8FA8C8]">
                          {adminBypass
                            ? "Admin Override ON · Any image accepted"
                            : "JPEG (.jpg / .jpeg) · Min 1920 × 1080 · Max 4 MB"}
                        </span>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={adminBypass ? "image/*" : ".jpg,.jpeg,image/jpeg"}
                        onChange={handleProcessedUpload}
                        className="sr-only"
                      />

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingFile(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          setIsDraggingFile(false);
                        }}
                        onDrop={handleDropFile}
                        className={`relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed transition-all duration-300 ${isDraggingFile
                          ? "border-blue-300 bg-blue-500/15 shadow-[0_0_40px_-10px_rgba(4,102,200,0.75)]"
                          : previewUrl
                            ? "border-blue-300/35 bg-[#020817]/80 hover:border-blue-300/60"
                            : "border-blue-200/25 bg-[#001233]/55 hover:border-blue-300/50 hover:bg-[#001845]/60"
                          }`}
                      >
                        {previewUrl ? (
                          <div className="p-4 sm:p-6">
                            <div className="relative overflow-hidden rounded-2xl border border-blue-200/15 bg-[#020611]">
                              <img
                                src={previewUrl}
                                alt="Uploaded photograph preview"
                                className="mx-auto max-h-[420px] min-h-[240px] w-full object-contain"
                              />
                            </div>

                            <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                              <div className="min-w-0 space-y-1">
                                <p className="truncate font-mono text-xs font-medium text-white">
                                  {processedFile
                                    ? `${processedFile.name} (${formatBytes(processedFile.size)})`
                                    : "Current uploaded JPEG"}
                                </p>
                                {imgDims && (
                                  <p
                                    className={`font-mono text-xs ${dimsValid || adminBypass
                                      ? "text-emerald-300"
                                      : "text-rose-300"
                                      }`}
                                  >
                                    {imgDims.width} × {imgDims.height} px
                                    {adminBypass
                                      ? " · Admin Override Active"
                                      : dimsValid
                                        ? " · Full HD OK"
                                        : " · Below 1920 × 1080 Minimum"}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  fileInputRef.current?.click();
                                }}
                                className="glass-interactive inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold text-white"
                              >
                                <Upload className="h-3.5 w-3.5 text-blue-300" />
                                Replace Image
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-12 text-center sm:min-h-[320px]">
                            <div className="icon-glass flex h-16 w-16 items-center justify-center rounded-2xl text-blue-200">
                              <ImageIcon className="h-7 w-7" />
                            </div>
                            <h3 className="mt-5 text-base font-semibold text-white sm:text-lg">
                              Drag &amp; drop your astrophotograph here
                            </h3>
                            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9FB5D1]">
                              or click anywhere in this window to browse from
                              your device.
                            </p>

                            <div className="mt-5 flex flex-wrap justify-center gap-2 font-mono text-[11px] text-blue-200">
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1">
                                .JPG / .JPEG (sRGB)
                              </span>
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1">
                                Min 1920 × 1080 px
                              </span>
                              <span className="rounded-full border border-blue-200/20 bg-[#001845]/80 px-3 py-1">
                                Max 4 MB
                              </span>
                            </div>

                            <span className="cta-primary mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-full px-6 text-xs font-semibold">
                              <Upload className="h-3.5 w-3.5" />
                              Choose Photograph
                            </span>
                          </div>
                        )}
                      </div>

                      {!adminBypass &&
                        (form3.formState.errors.processedFileName ||
                          form3.formState.errors.processedFileSize) && (
                          <p className="text-xs text-rose-300">
                            {form3.formState.errors.processedFileName
                              ?.message ||
                              form3.formState.errors.processedFileSize?.message}
                          </p>
                        )}
                    </div>

                    {/* Clean Google Drive Verification Link Card */}
                    <div className="glass-subtle rounded-2xl p-6">
                      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
                        <div className="lg:col-span-7">
                          <div className="flex items-center gap-2.5">
                            <span className="icon-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-blue-200">
                              <HardDrive className="h-4 w-4" />
                            </span>
                            <div>
                              <h3 className="text-sm font-semibold text-white">
                                Google Drive Verification Link{" "}
                                <span className="text-blue-300">*</span>
                              </h3>
                              <p className="text-xs text-[#9FB5D1]">
                                Set access to{" "}
                                <strong className="font-medium text-white">
                                  &ldquo;Anyone with the link can view&rdquo;
                                </strong>
                              </p>
                            </div>
                          </div>

                          <input
                            type={adminBypass ? "text" : "url"}
                            {...form3.register("rawDriveUrl")}
                            placeholder="https://drive.google.com/drive/folders/..."
                            className="mt-4 w-full rounded-xl border border-blue-200/20 bg-[#001233]/90 px-4 py-2.5 font-mono text-xs text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                          />
                          {!adminBypass && form3.formState.errors.rawDriveUrl && (
                            <p className="mt-1.5 text-xs text-rose-300">
                              {form3.formState.errors.rawDriveUrl.message}
                            </p>
                          )}
                        </div>

                        <div className="border-t border-blue-200/15 pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                          <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                            What to Include
                          </p>
                          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#B8CBE3]">
                            <li className="flex items-start gap-2.5">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-300 shadow-[0_0_8px_rgba(147,197,253,0.75)]"
                              />
                              <span>
                                Original unedited RAW files (or calibration
                                frames if stacked)
                              </span>
                            </li>
                            <li className="flex items-start gap-2.5">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-300 shadow-[0_0_8px_rgba(147,197,253,0.75)]"
                              />
                              <span>
                                A setup photograph or processing workflow
                                screenshots
                              </span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Equipment: 2 Clean Fields */}
                    <div className="space-y-4 border-t border-blue-200/15 pt-6">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                        Equipment
                      </h3>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Camera / Mobile Phone{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <input
                          {...form3.register("cameraModel")}
                          placeholder="e.g., Canon EOS Ra, Sony A7 IV, ZWO ASI2600MC, or Samsung S24 Ultra"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {!adminBypass && form3.formState.errors.cameraModel && (
                          <p className="mt-1 text-xs text-rose-300">
                            {form3.formState.errors.cameraModel.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Other Equipment
                        </label>
                        <AutoExpandTextarea
                          minRows={2}
                          maxHeightPx={240}
                          value={watchedOtherEquipment}
                          {...form3.register("otherEquipment")}
                          placeholder="List any lenses, telescopes, mount/tracker, guide scope, guide camera, filters, or tripod used."
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Flexible Acquisition Settings */}
                    <div className="space-y-4 border-t border-blue-200/15 pt-6">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                        Acquisition Settings
                      </h3>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Capture &amp; Exposure Details{" "}
                          <span className="text-blue-300">*</span>
                        </label>
                        <AutoExpandTextarea
                          minRows={3}
                          maxHeightPx={260}
                          value={watchedAcquisitionSettings}
                          {...form3.register("acquisitionSettings")}
                          placeholder="Enter your settings in your own format — e.g., 135mm, f/2.8, ISO 1600, 80 × 120s lights (2h 40m total), or 15s single exposure / planetary video specs."
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                        {!adminBypass &&
                          form3.formState.errors.acquisitionSettings && (
                            <p className="mt-1 text-xs text-rose-300">
                              {
                                form3.formState.errors.acquisitionSettings
                                  .message
                              }
                            </p>
                          )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Special Methods Used
                        </label>
                        <AutoExpandTextarea
                          minRows={2}
                          maxHeightPx={240}
                          value={watchedSpecialMethods}
                          {...form3.register("specialMethods")}
                          placeholder="e.g., Image stacking (80 lights, 20 darks, 25 flats, 30 biases), focus stacking, HDR blending, panorama/mosaic, lucky imaging..."
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Image Processing Workflow */}
                    <div className="space-y-4 border-t border-blue-200/15 pt-6">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                          Image Processing
                        </h3>
                        <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-blue-300/20 bg-blue-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-blue-100">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300" />
                          <span>
                            Even if you opt in for the{" "}
                            <strong className="font-semibold text-white">
                              Best Astroprocessor of the Year
                            </strong>{" "}
                            special award, your entry will not be considered for
                            it if no processing details are submitted here.
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Software Used
                        </label>
                        <input
                          {...form3.register("processingSoftware")}
                          placeholder="e.g., Siril, PixInsight, DeepSkyStacker, Photoshop, Lightroom"
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300">
                          Processing Workflow
                        </label>
                        <AutoExpandTextarea
                          minRows={3}
                          maxHeightPx={280}
                          value={watchedProcessingNotes}
                          {...form3.register("processingNotes")}
                          placeholder="Describe your pre-processing and post-processing steps."
                          className="glass-subtle mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/55 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-between border-t border-blue-200/10 pt-5">
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="glass-interactive inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-medium text-slate-200"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back
                      </button>
                      <button
                        type="submit"
                        className="cta-primary inline-flex h-11 items-center justify-center gap-2 rounded-full px-7 text-xs font-semibold"
                      >
                        Continue to Review
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.form>
                )}

                {/* STEP 4: REVIEW, SPECIAL AWARDS OPT-IN & SUBMIT */}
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
                    <div className="border-b border-blue-200/15 pb-4">
                      <h2 className="text-xl font-semibold text-white">
                        4. Review &amp; Submit
                      </h2>
                      <p className="mt-1 text-xs text-[#9FB5D1]">
                        Check your photograph and details before submitting.
                      </p>
                    </div>

                    {/* Uploaded Image Preview */}
                    <div className="glass-subtle overflow-hidden rounded-2xl p-4 sm:p-5">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
                          <ImageIcon className="h-3.5 w-3.5" />
                          Photograph Preview
                        </h3>
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 transition-colors hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          Change
                        </button>
                      </div>

                      {previewUrl ? (
                        <div className="overflow-hidden rounded-2xl border border-blue-200/15 bg-[#020611]">
                          <img
                            src={previewUrl}
                            alt={v2Snapshot.title || "Uploaded entry preview"}
                            className="mx-auto max-h-[420px] w-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-blue-200/20 bg-[#020611] text-xs text-slate-400">
                          No image selected
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="truncate font-mono text-blue-200">
                          {processedFile
                            ? `${processedFile.name} (${formatBytes(processedFile.size)})`
                            : editingEntry
                              ? "Keeping existing uploaded JPEG"
                              : "No file selected"}
                        </span>
                        {imgDims && (
                          <span
                            className={`font-mono text-[11px] ${dimsValid || adminBypass
                              ? "text-emerald-300"
                              : "text-rose-300"
                              }`}
                          >
                            {imgDims.width} × {imgDims.height} px
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Section 1 Review: General Details */}
                    <div className="glass-subtle rounded-2xl p-5">
                      <div className="mb-4 flex items-center justify-between gap-2 border-b border-blue-200/10 pb-3">
                        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
                          General Details
                        </h3>
                        <button
                          type="button"
                          onClick={() => goToStep(1)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 transition-colors hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                      </div>

                      <dl className="grid gap-4 sm:grid-cols-2">
                        <ReviewRow
                          label="Full Name"
                          value={v1Snapshot.fullName}
                        />
                        <ReviewRow
                          label="Date of Birth"
                          value={v1Snapshot.dateOfBirth}
                          mono
                        />
                        <ReviewRow
                          label="Account Email"
                          value={v1Snapshot.email}
                          mono
                        />
                        <ReviewRow
                          label="WhatsApp Number"
                          value={v1Snapshot.whatsappPhone}
                          mono
                        />
                        <ReviewRow
                          label="School / Astro Society / Organization"
                          value={v1Snapshot.affiliation || "Not provided"}
                        />
                        <ReviewRow
                          label="District"
                          value={v1Snapshot.district}
                        />
                        <ReviewRow
                          label="Track"
                          value={
                            activeTrack === "YOUNG"
                              ? "Young Competition (Under 18)"
                              : "Open Competition"
                          }
                        />
                        {activeTrack === "OPEN" && (
                          <ReviewRow
                            label="NIC Number"
                            value={v1Snapshot.nicNumber?.toUpperCase()}
                            mono
                          />
                        )}
                      </dl>
                    </div>

                    {/* Section 2 Review: Entry Details */}
                    <div className="glass-subtle rounded-2xl p-5">
                      <div className="mb-4 flex items-center justify-between gap-2 border-b border-blue-200/10 pb-3">
                        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
                          Entry Details
                        </h3>
                        <button
                          type="button"
                          onClick={() => goToStep(2)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 transition-colors hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                      </div>

                      <dl className="grid gap-4 sm:grid-cols-2">
                        <ReviewRow
                          label="Photograph Title"
                          value={v2Snapshot.title}
                          fullWidth={activeTrack === "YOUNG"}
                        />
                        {activeTrack === "OPEN" && (
                          <ReviewRow
                            label="Category"
                            value={openCategoryLabel}
                          />
                        )}
                        <ReviewRow
                          label="Capture Date"
                          value={formattedReviewDate || v2Snapshot.captureDate}
                          mono
                        />
                        <ReviewRow
                          label="Shooting Location"
                          value={v2Snapshot.captureLocation}
                        />
                        <ReviewRow
                          label="Sky Conditions"
                          value={v2Snapshot.skyConditions}
                          fullWidth
                        />
                        <ReviewRow
                          label="Subject Description"
                          value={v2Snapshot.description}
                          fullWidth
                        />
                      </dl>
                    </div>

                    {/* Section 3 Review: Technical Details */}
                    <div className="glass-subtle rounded-2xl p-5">
                      <div className="mb-4 flex items-center justify-between gap-2 border-b border-blue-200/10 pb-3">
                        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
                          Photo &amp; Technical Details
                        </h3>
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 transition-colors hover:text-white"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                      </div>

                      <dl className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <dt className="text-[11px] font-medium uppercase tracking-wider text-[#7E98B8]">
                            Google Drive Verification Link
                          </dt>
                          <dd className="mt-1 break-all font-mono text-xs text-blue-200">
                            {safeExternalUrl(v3Snapshot.rawDriveUrl) ? (
                              <a
                                href={safeExternalUrl(v3Snapshot.rawDriveUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 hover:text-white"
                              >
                                {v3Snapshot.rawDriveUrl}
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            ) : v3Snapshot.rawDriveUrl ? (
                              v3Snapshot.rawDriveUrl
                            ) : (
                              "—"
                            )}
                          </dd>
                        </div>

                        <ReviewRow
                          label="Camera / Mobile Phone"
                          value={v3Snapshot.cameraModel}
                          fullWidth={!v3Snapshot.otherEquipment}
                        />
                        {v3Snapshot.otherEquipment && (
                          <ReviewRow
                            label="Other Equipment"
                            value={v3Snapshot.otherEquipment}
                          />
                        )}
                        <ReviewRow
                          label="Acquisition Settings"
                          value={v3Snapshot.acquisitionSettings}
                          fullWidth
                        />
                        {v3Snapshot.specialMethods && (
                          <ReviewRow
                            label="Special Methods Used"
                            value={v3Snapshot.specialMethods}
                            fullWidth
                          />
                        )}
                        <ReviewRow
                          label="Software Used"
                          value={v3Snapshot.processingSoftware || "Not provided"}
                          fullWidth={!v3Snapshot.processingNotes}
                        />
                        {v3Snapshot.processingNotes && (
                          <ReviewRow
                            label="Processing Workflow"
                            value={v3Snapshot.processingNotes}
                            fullWidth
                          />
                        )}
                      </dl>
                    </div>

                    {/* Special Awards Opt-In (Right After Review) */}
                    <div className="border-t border-blue-200/15 pt-6">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Special Awards Opt-In
                          </h3>
                          <p className="mt-1 text-xs text-[#9FB5D1]">
                            Select any special awards you would like to enter
                            with this photograph.
                          </p>
                        </div>
                        <Link
                          href="/rules#special-awards"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-300 transition-colors hover:text-white"
                        >
                          Award Rules
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-3">
                        {AWARD_CARDS.map((award) => {
                          const Icon = award.icon;
                          const checked =
                            award.field === "mostPopularOptIn"
                              ? watchedPopularOptIn
                              : award.field === "isMobileCapture"
                                ? watchedMobileOptIn
                                : watchedAstroOptIn;

                          return (
                            <button
                              key={award.id}
                              type="button"
                              role="checkbox"
                              aria-checked={checked}
                              onClick={() =>
                                form4.setValue(award.field, !checked, {
                                  shouldDirty: true,
                                })
                              }
                              className={`group flex h-full flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-300 ${checked
                                ? "border-blue-300/65 bg-blue-500/15 shadow-[0_0_28px_-10px_rgba(4,102,200,0.75)]"
                                : "card-spotlight-hover card-spotlight-soft"
                                }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div
                                    className={`icon-glass flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${checked
                                      ? "border-blue-200/50 bg-blue-400/25 text-white"
                                      : "text-blue-200"
                                      }`}
                                  >
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors ${checked
                                      ? "border-blue-200/60 bg-blue-400/25 text-white"
                                      : "border-blue-200/15 bg-[#001845]/75 text-[#8FA8C8]"
                                      }`}
                                  >
                                    {checked ? (
                                      <>
                                        <Check className="h-3 w-3" />
                                        Opted In
                                      </>
                                    ) : (
                                      "Opt In"
                                    )}
                                  </span>
                                </div>

                                <h4 className="mt-4 text-sm font-semibold text-white">
                                  {award.title}
                                </h4>
                                <p className="mt-2 text-xs leading-relaxed text-[#B8CBE3]">
                                  {award.description}
                                </p>
                              </div>

                              <p className="mt-4 border-t border-blue-200/10 pt-3 font-mono text-[10px] text-blue-200/90">
                                {award.requirement}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      {watchedMobileOptIn && (
                        <div className="mt-4">
                          <label className="block text-xs font-medium text-blue-100">
                            Additional Mobile Device Details
                          </label>
                          <AutoExpandTextarea
                            minRows={2}
                            maxHeightPx={200}
                            value={form4.watch("mobileSpecs")}
                            {...form4.register("mobileSpecs")}
                            placeholder="Mobile phone name/model, lens/sensor, specialized camera or Pro/RAW software used, tripod or clip-on optics, etc."
                            className="glass-subtle mt-1.5 w-full rounded-xl border-blue-300/35 px-4 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-[#7E98B8] focus:border-blue-300/65 focus:outline-none"
                          />
                        </div>
                      )}

                      {watchedAstroOptIn && !hasProcessingDetails && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
                          <div className="flex items-start gap-2.5">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                            <span>
                              No processing details were entered in Step 3. Even
                              with Best Astroprocessor opted in, your entry will
                              not be considered for this award without
                              processing details.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => goToStep(3)}
                            className="shrink-0 rounded-full border border-amber-300/40 bg-amber-400/15 px-3.5 py-1.5 font-semibold text-amber-100 transition-colors hover:bg-amber-400/25"
                          >
                            Add Details
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Simple Required Declarations */}
                    <div className="space-y-3 border-t border-blue-200/15 pt-6">
                      <h3 className="text-sm font-semibold text-white">
                        Confirmations
                      </h3>

                      <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-200 transition-colors hover:border-blue-300/30">
                        <input
                          type="checkbox"
                          {...form4.register("ethicsOriginalAck")}
                          className="mt-1 rounded border-blue-300/45 bg-transparent"
                        />
                        <span>
                          This is my own original photograph captured in 2026
                          using equipment I operated myself.
                        </span>
                      </label>

                      <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-200 transition-colors hover:border-blue-300/30">
                        <input
                          type="checkbox"
                          {...form4.register("ethicsNoAiAck")}
                          className="mt-1 rounded border-blue-300/45 bg-transparent"
                        />
                        <span>
                          No AI generation, upscaling, sky replacement,
                          watermarks, borders, or text overlays were used.
                        </span>
                      </label>

                      <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-200 transition-colors hover:border-blue-300/30">
                        <input
                          type="checkbox"
                          {...form4.register("ethicsDriveAck")}
                          className="mt-1 rounded border-blue-300/45 bg-transparent"
                        />
                        <span>
                          My Google Drive link is set to &ldquo;Anyone with the
                          link can view&rdquo; and includes raw data plus a
                          setup photo or workflow screenshots.
                        </span>
                      </label>

                      <label className="glass-subtle flex cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-sm text-slate-200 transition-colors hover:border-blue-300/30">
                        <input
                          type="checkbox"
                          {...form4.register("ethicsLicenseAck")}
                          className="mt-1 rounded border-blue-300/45 bg-transparent"
                        />
                        <span>
                          I retain copyright and allow SEDS Juniors to display
                          this photograph with credit
                          {watchedPopularOptIn
                            ? " (including for Most Popular social media voting)"
                            : ""}
                          .
                        </span>
                      </label>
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

                    <div className="flex flex-col gap-3 border-t border-blue-200/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => goToStep(3)}
                        className="glass-interactive inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-medium text-slate-200 disabled:opacity-50"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back
                      </button>

                      <div className="flex flex-col items-end gap-1.5">
                        <button
                          type="submit"
                          disabled={
                            submitting ||
                            serviceUnavailable ||
                            (!adminBypass && !allDeclarationsChecked)
                          }
                          className="cta-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-8 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              {adminBypass
                                ? "Submit (Admin Override)"
                                : editingEntry
                                  ? "Save Updated Entry"
                                  : "Submit Official Entry"}
                            </>
                          )}
                        </button>
                        {!adminBypass && !allDeclarationsChecked && (
                          <p className="text-[11px] text-[#8FA8C8]">
                            Check all confirmations above to submit.
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[920px] px-4 py-20 text-sm text-slate-400">
          Loading submission portal...
        </div>
      }
    >
      <SubmitWizardContent />
    </Suspense>
  );
}
