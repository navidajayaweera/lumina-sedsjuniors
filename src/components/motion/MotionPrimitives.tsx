"use client";

import React from "react";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";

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
