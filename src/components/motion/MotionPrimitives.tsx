"use client";

import React, { useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";
import { ChevronDown } from "lucide-react";

export const FLUID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface FadeInProps extends HTMLMotionProps<"div"> {
  delay?: number;
  yOffset?: number;
}

export function FadeIn({
  children,
  delay = 0,
  yOffset = 18,
  className,
  ...props
}: FadeInProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: yOffset }}
      whileInView={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{
        duration: 0.6,
        delay,
        ease: FLUID_EASE,
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.07,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.54, ease: FLUID_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface AccordionRow {
  id: string;
  question: string;
  answer: string;
  meta?: string;
}

export function SmoothAccordion({ items }: { items: AccordionRow[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className={`overflow-hidden rounded-2xl transition-colors duration-300 ${
              isOpen
                ? "glass border-blue-300/35"
                : "glass-subtle hover:border-blue-300/25"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
            >
              <div className="flex items-center gap-3.5">
                <span className="font-mono text-[11px] tabular-nums text-[#647D9E]">
                  ({String(idx + 1).padStart(3, "0")})
                </span>
                <span className="text-sm font-medium text-white">
                  {item.question}
                </span>
                {item.meta && (
                  <span className="hidden font-mono text-[11px] text-[#647D9E] sm:inline">
                    {item.meta}
                  </span>
                )}
              </div>
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.28, ease: FLUID_EASE }}
                className="shrink-0 text-blue-300"
              >
                <ChevronDown className="h-4 w-4" />
              </motion.span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: FLUID_EASE }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-blue-200/10 px-6 pb-5 pt-4 text-sm leading-relaxed text-[#9FB5D1]">
                    {item.answer}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
