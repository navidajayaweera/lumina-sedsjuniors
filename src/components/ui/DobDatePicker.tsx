"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { formatCaptureDateLabel } from "@/components/ui/CaptureDatePicker";

interface DobDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  minYear?: number;
  maxDate?: string;
}

type PickerView = "days" | "months" | "years";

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

export function DobDatePicker({
  value,
  onChange,
  minYear = 1920,
  maxDate,
}: DobDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PickerView>("days");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeYearRef = useRef<HTMLButtonElement | null>(null);

  const todayIso = useMemo(() => {
    if (maxDate && /^\d{4}-\d{2}-\d{2}$/.test(maxDate)) return maxDate;
    const now = new Date();
    return toIso(now.getFullYear(), now.getMonth(), now.getDate());
  }, [maxDate]);

  const maxYear = Number(todayIso.slice(0, 4));
  const minIso = `${minYear}-01-01`;

  const initialMonth = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split("-").map(Number);
      return { year: y, month: m - 1 };
    }
    return { year: Math.min(2005, maxYear), month: 0 };
  }, [value, maxYear]);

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
        setView("days");
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setView("days");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (open && view === "years" && activeYearRef.current) {
      activeYearRef.current.scrollIntoView({ block: "center" });
    }
  }, [open, view]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y -= 1) {
      list.push(y);
    }
    return list;
  }, [maxYear, minYear]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const canGoPrev = viewYear > minYear || viewMonth > 0;
  const canGoNext =
    viewYear < maxYear ||
    (viewYear === maxYear && viewMonth < Number(todayIso.slice(5, 7)) - 1);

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
    onChange(iso);
    setOpen(false);
    setView("days");
  };

  const displayValue = formatCaptureDateLabel(value);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <button
          type="button"
          aria-label="Date of Birth"
          aria-expanded={open}
          onClick={() => {
            setOpen((v) => !v);
            setView("days");
          }}
          className={`glass-subtle mt-2 flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm transition-colors focus:border-blue-300/55 focus:outline-none ${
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
                Select your date of birth
              </span>
            )}
          </span>

          {value && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date of birth"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
        </button>
      </div>

      {open && (
        <div className="glass absolute left-0 top-full z-40 mt-2 w-full min-w-[290px] max-w-[340px] rounded-2xl border border-blue-300/30 bg-[#020b24]/95 p-4 shadow-[0_24px_60px_-14px_rgba(0,6,24,0.95)] backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-3">
            <button
              type="button"
              disabled={view !== "days" || !canGoPrev}
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="glass-subtle flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 transition-colors hover:border-blue-300/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setView((v) => (v === "months" ? "days" : "months"))
                }
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold tracking-tight text-white transition-colors hover:bg-blue-400/15"
              >
                {MONTH_NAMES[viewMonth]}
                <ChevronDown
                  className={`h-3 w-3 text-blue-300 transition-transform ${
                    view === "months" ? "rotate-180" : ""
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() =>
                  setView((v) => (v === "years" ? "days" : "years"))
                }
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-sm font-semibold text-blue-300 transition-colors hover:bg-blue-400/15 hover:text-blue-200"
              >
                {viewYear}
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${
                    view === "years" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={view !== "days" || !canGoNext}
              onClick={goNextMonth}
              aria-label="Next month"
              className="glass-subtle flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 transition-colors hover:border-blue-300/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {view === "months" ? (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {MONTH_NAMES.map((name, idx) => {
                const monthStart = toIso(viewYear, idx, 1);
                const disabled = monthStart > todayIso;
                const active = idx === viewMonth;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setViewMonth(idx);
                      setView("days");
                    }}
                    className={`rounded-lg py-2 text-xs font-medium transition-all ${
                      active
                        ? "cta-primary font-semibold text-white"
                        : "text-slate-200 hover:bg-blue-400/15 hover:text-white"
                    } disabled:cursor-not-allowed disabled:opacity-25`}
                  >
                    {name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          ) : view === "years" ? (
            <div className="grid max-h-52 grid-cols-4 gap-1.5 overflow-y-auto py-1 pr-1">
              {years.map((y) => {
                const active = y === viewYear;
                return (
                  <button
                    key={y}
                    ref={active ? activeYearRef : undefined}
                    type="button"
                    onClick={() => {
                      setViewYear(y);
                      const maxMonthForYear =
                        y === maxYear ? Number(todayIso.slice(5, 7)) - 1 : 11;
                      if (viewMonth > maxMonthForYear) {
                        setViewMonth(maxMonthForYear);
                      }
                      setView("days");
                    }}
                    className={`rounded-lg py-2 font-mono text-xs transition-all ${
                      active
                        ? "cta-primary font-semibold text-white"
                        : "text-slate-200 hover:bg-blue-400/15 hover:text-white"
                    }`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 pb-1.5 text-center font-mono text-[10px] uppercase tracking-wider text-[#7E98B8]">
                {WEEKDAYS.map((day) => (
                  <span key={day} className="py-1">
                    {day}
                  </span>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <span key={`empty-${i}`} />
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const iso = toIso(viewYear, viewMonth, day);
                  const disabled = iso < minIso || iso > todayIso;
                  const isSelected = iso === value;

                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDayClick(iso)}
                      className={`flex h-9 w-full items-center justify-center rounded-lg font-mono text-xs transition-all ${
                        isSelected
                          ? "cta-primary font-semibold text-white"
                          : "text-slate-200 hover:bg-blue-400/15 hover:text-white"
                      } disabled:cursor-not-allowed disabled:opacity-25`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Footer Controls */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-blue-200/10 pt-3">
            <p className="text-[11px] text-[#8FA8C8]">
              {view === "years"
                ? "Select birth year"
                : view === "months"
                  ? "Select birth month"
                  : "Tap month or year to jump"}
            </p>
            <button
              type="button"
              onClick={() => {
                if (view !== "days") {
                  setView("days");
                } else {
                  setOpen(false);
                }
              }}
              className="rounded-full border border-blue-300/35 bg-blue-500/20 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-blue-500/30"
            >
              {view === "days" ? "Done" : "Back"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
