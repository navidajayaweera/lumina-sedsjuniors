"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { PANEL_TRANSITION } from "@/components/motion/MotionPrimitives";

export interface GlassSelectOption {
  value: string;
  label: string;
}

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: GlassSelectOption[];
  ariaLabel?: string;
  variant?: "pill" | "field";
  className?: string;
}

export function GlassSelect({
  value,
  onChange,
  options,
  ariaLabel,
  variant = "pill",
  className = "",
}: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption =
    options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const triggerClasses =
    variant === "pill"
      ? "glass-interactive inline-flex h-9 w-full items-center justify-between gap-2.5 rounded-full px-4 text-xs font-medium text-slate-100"
      : "glass-subtle flex h-11 w-full items-center justify-between gap-2.5 rounded-xl px-4 text-sm text-slate-100 transition-colors hover:border-blue-300/40 focus:border-blue-300/55 focus:outline-none";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={triggerClasses}
      >
        <span className="truncate">{selectedOption?.label ?? ""}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-blue-300 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={PANEL_TRANSITION}
            className="absolute left-0 right-0 z-50 mt-2 max-h-60 min-w-[180px] overflow-y-auto rounded-2xl border border-blue-300/25 bg-[#020b22]/95 p-1.5 shadow-[0_18px_48px_rgba(0,4,16,0.85)] backdrop-blur-xl"
          >
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                      variant === "pill" ? "text-xs" : "text-sm"
                    } ${
                      active
                        ? "bg-blue-500/20 font-medium text-white"
                        : "text-[#B8CBE3] hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
