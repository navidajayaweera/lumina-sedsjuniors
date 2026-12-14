"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

interface CaptureDatePickerProps {
  startDate: string;
  endDate?: string;
  onChange: (startDate: string, endDate: string) => void;
  minDate?: string;
  maxDate?: string;
  allowAnyYear?: boolean;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function formatCaptureDateLabel(
  startDate: string,
  endDate?: string
): string {
  if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return "";
  const formatSingle = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return iso;
    const monthShort = MONTH_NAMES[m - 1]?.slice(0, 3) ?? "";
    return `${monthShort} ${d}, ${y}`;
  };

  if (
    endDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(endDate) &&
    endDate !== startDate
  ) {
    return `${formatSingle(startDate)} – ${formatSingle(endDate)}`;
  }

  return formatSingle(startDate);
}

/**
 * Extracts a clean ISO end date from `captureDatesExtra` if stored as
 * `YYYY-MM-DD` or `YYYY-MM-DD to YYYY-MM-DD`.
 */
export function parseEndDateFromExtra(extra?: string): string {
  if (!extra) return "";
  const trimmed = extra.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const rangeMatch = trimmed.match(/^\d{4}-\d{2}-\d{2}\s+to\s+(\d{4}-\d{2}-\d{2})$/);
  return rangeMatch ? rangeMatch[1] : "";
}

export function CaptureDatePicker({
  startDate,
  endDate = "",
  onChange,
  minDate = "2026-01-01",
  maxDate = "2026-12-31",
  allowAnyYear = false,
}: CaptureDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [hoverIso, setHoverIso] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const initialMonth = useMemo(() => {
    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      const [y, m] = startDate.split("-").map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    if (!allowAnyYear) {
      return { year: 2026, month: now.getFullYear() === 2026 ? now.getMonth() : 11 };
    }
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [startDate, allowAnyYear]);

  const [viewYear, setViewYear] = useState(initialMonth.year);
  const [viewMonth, setViewMonth] = useState(initialMonth.month);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const canGoPrev = allowAnyYear || viewYear > 2026 || viewMonth > 0;
  const canGoNext = allowAnyYear || viewYear < 2026 || viewMonth < 11;

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    // If no start date yet, or a full range is already chosen, start a new single-date selection
    if (!startDate || (startDate && endDate)) {
      onChange(iso, "");
      return;
    }

    // Clicking the same date confirms single-date selection
    if (iso === startDate) {
      onChange(iso, "");
      setOpen(false);
      return;
    }

    // Otherwise create an ordered range
    if (iso < startDate) {
      onChange(iso, startDate);
    } else {
      onChange(startDate, iso);
    }
  };

  const displayValue = formatCaptureDateLabel(startDate, endDate);

  // Preview range while hovering after picking start date
  const previewStart =
    startDate && !endDate && hoverIso && hoverIso < startDate
      ? hoverIso
      : startDate;
  const previewEnd =
    startDate && !endDate && hoverIso && hoverIso !== startDate
      ? hoverIso < startDate
        ? startDate
        : hoverIso
      : endDate;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`glass-subtle mt-1.5 flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition-colors focus:border-blue-300/55 focus:outline-none ${
            open ? "border-blue-300/55" : "hover:border-blue-300/30"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-blue-300" />
            {displayValue ? (
              <span className="truncate font-mono text-sm text-slate-100">
                {displayValue}
              </span>
            ) : (
              <span className="truncate text-[#7E98B8]">
                Select a capture date or date range
              </span>
            )}
          </span>

          {startDate && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange("", "");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange("", "");
                }
              }}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
        </button>
      </div>

      {open && (
        <div className="glass absolute left-0 top-full z-40 mt-2 w-full min-w-[290px] max-w-[340px] rounded-2xl border border-blue-300/30 bg-[#020b24]/95 p-4 shadow-[0_24px_60px_-14px_rgba(0,6,24,0.95)] backdrop-blur-xl">
          {/* Month Header */}
          <div className="flex items-center justify-between gap-2 pb-3">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="glass-subtle flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 transition-colors hover:border-blue-300/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <p className="text-sm font-semibold tracking-tight text-white">
              {MONTH_NAMES[viewMonth]}{" "}
              <span className="font-mono text-blue-300">{viewYear}</span>
            </p>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={goNextMonth}
              aria-label="Next month"
              className="glass-subtle flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 transition-colors hover:border-blue-300/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 pb-1.5 text-center font-mono text-[10px] uppercase tracking-wider text-[#7E98B8]">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div
            className="grid grid-cols-7 gap-1"
            onMouseLeave={() => setHoverIso(null)}
          >
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = toIso(viewYear, viewMonth, day);
              const disabled =
                !allowAnyYear && (iso < minDate || iso > maxDate);

              const isStart = iso === startDate;
              const isEnd = Boolean(endDate) && iso === endDate;
              const isEndpoint = isStart || isEnd;
              const inRange =
                Boolean(previewStart && previewEnd) &&
                iso > previewStart &&
                iso < previewEnd;

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  onMouseEnter={() => {
                    if (!disabled) setHoverIso(iso);
                  }}
                  onClick={() => handleDayClick(iso)}
                  className={`flex h-9 w-full items-center justify-center rounded-lg font-mono text-xs transition-all ${
                    isEndpoint
                      ? "cta-primary font-semibold text-white"
                      : inRange
                        ? "bg-blue-500/25 text-blue-100"
                        : "text-slate-200 hover:bg-blue-400/15 hover:text-white"
                  } disabled:cursor-not-allowed disabled:opacity-25`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Controls */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-blue-200/10 pt-3">
            <p className="text-[11px] text-[#8FA8C8]">
              {!startDate
                ? "Pick one date, or two for a range"
                : endDate
                  ? "Range selected"
                  : "Pick another date for a range, or Done"}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-blue-300/35 bg-blue-500/20 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-blue-500/30"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
