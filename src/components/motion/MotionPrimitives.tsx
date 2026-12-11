"use client";

import React, { useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";
import { ChevronDown } from "lucide-react";

export const FLUID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MOTION_DURATION = {
  fast: 0.24,
  base: 0.3,
  reveal: 0.5,
  staggerItem: 0.46,
} as const;

export const VIEWPORT_CONFIG = {
  once: true,
  amount: "some" as const,
  margin: "0px 0px -32px 0px",
};

export const INDICATOR_TRANSITION = {
  duration: MOTION_DURATION.base,
  ease: FLUID_EASE,
};

export const PANEL_TRANSITION = {
  duration: MOTION_DURATION.fast,
  ease: FLUID_EASE,
};

export const ACCORDION_TRANSITION = {
  duration: MOTION_DURATION.base,
  ease: FLUID_EASE,
};

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

interface FadeInProps extends HTMLMotionProps<"div"> {
  delay?: number;
  yOffset?: number;
  /** Use mount animation instead of scroll-triggered whileInView for above-the-fold hero/headers */
  immediate?: boolean;
}

export function FadeIn({
  children,
  delay = 0,
  yOffset = 14,
  immediate = false,
  className,
  ...props
}: FadeInProps) {
  const reduced = useReducedMotion();
  const initialState = reduced ? { opacity: 0 } : { opacity: 0, y: yOffset };
  const visibleState = reduced ? { opacity: 1 } : { opacity: 1, y: 0 };

  return (
    <motion.div
      initial={initialState}
      animate={immediate ? visibleState : undefined}
      whileInView={immediate ? undefined : visibleState}
      viewport={immediate ? undefined : VIEWPORT_CONFIG}
      transition={{
        duration: MOTION_DURATION.reveal,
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
      viewport={VIEWPORT_CONFIG}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.06,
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
        hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: MOTION_DURATION.staggerItem, ease: FLUID_EASE },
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
                <span className="font-mono text-[11px] tabular-nums text-[#8FA8C8]">
                  ({String(idx + 1).padStart(3, "0")})
                </span>
                <span className="text-sm font-medium text-white">
                  {item.question}
                </span>
                {item.meta && (
                  <span className="hidden font-mono text-[11px] text-[#8FA8C8] sm:inline">
                    {item.meta}
                  </span>
                )}
              </div>
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={PANEL_TRANSITION}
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
                  transition={ACCORDION_TRANSITION}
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
