"use client";

import React, { useCallback, useEffect, useRef } from "react";

interface AutoExpandTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
  maxHeightPx?: number;
}

export const AutoExpandTextarea = React.forwardRef<
  HTMLTextAreaElement,
  AutoExpandTextareaProps
>(function AutoExpandTextarea(
  {
    minRows = 3,
    maxHeightPx = 280,
    className = "",
    onChange,
    onInput,
    value,
    defaultValue,
    ...rest
  },
  forwardedRef
) {
  const innerRef = useRef<HTMLTextAreaElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      innerRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const resize = useCallback(() => {
    const el = innerRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, maxHeightPx);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > maxHeightPx ? "auto" : "hidden";
  }, [maxHeightPx]);

  useEffect(() => {
    resize();
  }, [resize, value, defaultValue]);

  return (
    <textarea
      ref={setRefs}
      rows={minRows}
      value={value}
      defaultValue={defaultValue}
      onInput={(e) => {
        resize();
        onInput?.(e);
      }}
      onChange={(e) => {
        resize();
        onChange?.(e);
      }}
      className={`resize-none ${className}`}
      {...rest}
    />
  );
});
