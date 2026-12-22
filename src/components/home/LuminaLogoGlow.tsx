"use client";

import React, { useEffect, useRef } from "react";

const MASK = (src: string): React.CSSProperties => ({
  WebkitMaskImage: `url(${src})`,
  maskImage: `url(${src})`,
  WebkitMaskSize: "100% 100%",
  maskSize: "100% 100%",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
});

function shouldUseLightweightGlow(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (!window.matchMedia("(pointer: fine)").matches) return true;
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (
    (typeof cores === "number" && cores <= 4) ||
    (typeof mem === "number" && mem <= 4)
  );
}

/**
 * LUMINA wordmark with a cursor-reactive luminous glow.
 * Every effect layer is masked by the logo's own alpha, so light, rays and halo
 * follow the letter shapes (never a rectangle). Automatically scales down to a
 * lightweight static bloom on touch devices, older hardware, and reduced-motion.
 */
export function LuminaLogoGlow({
  src,
  alt,
  className = "",
  imgClassName = "",
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const innerGlowRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const raysWrapRef = useRef<HTMLDivElement | null>(null);
  const raysRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const innerGlow = innerGlowRef.current;
    const halo = haloRef.current;
    const raysWrap = raysWrapRef.current;
    const rays = raysRef.current;
    if (!wrap || !stage || !innerGlow || !halo || !raysWrap || !rays) return;

    const lightweight = shouldUseLightweightGlow();

    let w = 1;
    let h = 1;
    let left = 0;
    let top = 0;
    let pad = 0;
    let rectDirty = false;
    const measure = () => {
      const r = wrap.getBoundingClientRect();
      w = r.width || 1;
      h = r.height || 1;
      left = r.left;
      top = r.top;
      pad = Math.round(Math.max(w, h) * 0.45);
      raysWrap.style.inset = `${-pad}px`;
      rays.style.inset = `${pad}px`;
      rectDirty = false;
    };
    measure();

    const applyStaticGlow = () => {
      const cxp = `${(w * 0.5).toFixed(1)}px`;
      const cyp = `${(h * 0.48).toFixed(1)}px`;
      innerGlow.style.background = `radial-gradient(circle at ${cxp} ${cyp}, rgba(255,255,255,0.16) 0px, rgba(147,197,253,0.10) ${(w * 0.22).toFixed(0)}px, rgba(4,102,200,0) ${(w * 0.52).toFixed(0)}px)`;
      innerGlow.style.opacity = "0.7";
      halo.style.background = `radial-gradient(circle at ${cxp} ${cyp}, rgba(191,219,254,0.28) 0px, rgba(59,130,246,0.22) ${(w * 0.26).toFixed(0)}px, rgba(4,102,200,0.18) ${(w * 0.72).toFixed(0)}px)`;
      halo.style.opacity = "0.7";
      raysWrap.style.opacity = "0";
    };

    // Always paint static ambient bloom immediately at 0% idle CPU
    applyStaticGlow();

    if (lightweight) {
      return;
    }

    const t = { x: w * 0.5, y: h * 0.48, near: 0, hasPointer: false };
    const s = { x: w * 0.5, y: h * 0.48, near: 0, speed: 0 };
    let lastX = 0;
    let lastY = 0;
    let rafId = 0;
    let visible = true;

    const schedule = () => {
      if (!rafId && visible && !document.hidden) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (rectDirty) measure();
      const dx = e.clientX - left;
      const dy = e.clientY - top;
      const ex = Math.max(0, -dx, dx - w);
      const ey = Math.max(0, -dy, dy - h);
      const dist = Math.hypot(ex, ey);
      t.x = Math.max(-w * 0.15, Math.min(w * 1.15, dx));
      t.y = Math.max(-h * 0.6, Math.min(h * 1.6, dy));
      t.near = Math.max(0, 1 - dist / 340);
      t.hasPointer = true;
      s.speed = Math.min(
        1,
        s.speed + Math.hypot(e.clientX - lastX, e.clientY - lastY) / 90
      );
      lastX = e.clientX;
      lastY = e.clientY;
      schedule();
    };
    const onLeave = () => {
      t.near = 0;
      t.x = w * 0.5;
      t.y = h * 0.48;
      schedule();
    };
    const markRectDirty = () => {
      rectDirty = true;
    };

    const render = (time: number) => {
      rafId = 0;
      if (!visible || document.hidden) return;

      s.x += (t.x - s.x) * 0.16;
      s.y += (t.y - s.y) * 0.16;
      s.near += (t.near - s.near) * 0.12;
      s.speed *= 0.86;

      const sec = time / 1000;
      const power = Math.min(1, 0.24 + s.near * 0.44 + s.speed * 0.15);

      const cx = t.hasPointer ? s.x : w * 0.5;
      const cy = t.hasPointer ? s.y : h * 0.48;
      const cxp = `${cx.toFixed(1)}px`;
      const cyp = `${cy.toFixed(1)}px`;

      // 1) inner light that sweeps over the letters
      innerGlow.style.background = `radial-gradient(circle at ${cxp} ${cyp}, rgba(255,255,255,${(0.4 * power + 0.05).toFixed(3)}) 0px, rgba(147,197,253,${(0.28 * power).toFixed(3)}) ${(w * 0.16).toFixed(0)}px, rgba(4,102,200,0) ${(w * 0.5).toFixed(0)}px)`;
      innerGlow.style.opacity = String(0.55 + 0.45 * power);

      // 2) soft halo hugging the letter shapes
      halo.style.background = `radial-gradient(circle at ${cxp} ${cyp}, rgba(191,219,254,${(0.6 * power).toFixed(3)}) 0px, rgba(59,130,246,${(0.42 * power + 0.06).toFixed(3)}) ${(w * 0.22).toFixed(0)}px, rgba(4,102,200,0.22) ${(w * 0.7).toFixed(0)}px)`;
      halo.style.opacity = String(0.55 + 0.45 * power);

      // 3) god-rays only while the pointer is near the wordmark
      if (s.near > 0.02) {
        const ang = sec * 6 + (cx / w) * 40;
        const rayA = (0.32 + 0.4 * power).toFixed(3);
        raysWrap.style.opacity = String(Math.min(0.75, s.near * (0.3 + 0.45 * power)));
        const pcx = `${(cx + pad).toFixed(1)}px`;
        const pcy = `${(cy + pad).toFixed(1)}px`;
        const fade = `radial-gradient(circle at ${pcx} ${pcy}, #000 0px, rgba(0,0,0,0.75) ${(w * 0.25).toFixed(0)}px, transparent ${(w * (0.55 + 0.15 * power)).toFixed(0)}px)`;
        raysWrap.style.webkitMaskImage = fade;
        raysWrap.style.maskImage = fade;
        rays.style.transformOrigin = `${cxp} ${cyp}`;
        rays.style.transform = `scale(${(1.08 + 0.06 * power).toFixed(3)})`;
        rays.style.background = [
          `repeating-conic-gradient(from ${ang.toFixed(1)}deg at ${cxp} ${cyp}, rgba(224,242,254,${rayA}) 0deg, rgba(147,197,253,0) 3deg, rgba(147,197,253,0) 11deg, rgba(224,242,254,${rayA}) 14deg)`,
          `repeating-conic-gradient(from ${(-ang * 0.6 + 7).toFixed(1)}deg at ${cxp} ${cyp}, rgba(96,165,250,${(0.7 * power).toFixed(3)}) 0deg, rgba(96,165,250,0) 5deg, rgba(96,165,250,0) 17deg, rgba(96,165,250,${(0.7 * power).toFixed(3)}) 23deg)`,
        ].join(",");
      } else {
        raysWrap.style.opacity = "0";
      }

      // 4) subtle drift of the whole wordmark opposite the light
      const nx = (cx / w - 0.5) * 2;
      const ny = (cy / h - 0.5) * 2;
      const mx = -nx * 0.8 * (0.4 + s.near);
      const my = -ny * 0.5 * (0.4 + s.near);
      stage.style.transform = `perspective(900px) translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) rotateY(${(nx * 0.5 * s.near).toFixed(2)}deg) rotateX(${(-ny * 0.4 * s.near).toFixed(2)}deg)`;

      const settled =
        Math.abs(t.x - s.x) < 0.35 &&
        Math.abs(t.y - s.y) < 0.35 &&
        Math.abs(t.near - s.near) < 0.008 &&
        s.speed < 0.01;

      if (!settled) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        rectDirty = true;
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    io.observe(wrap);
    const ro = new ResizeObserver(markRectDirty);
    ro.observe(wrap);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", markRectDirty, { passive: true });
    window.addEventListener("resize", markRectDirty);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", markRectDirty);
      window.removeEventListener("resize", markRectDirty);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [src]);

  return (
    <div
      ref={wrapRef}
      className={`relative ${className}`}
      style={{ contain: "layout style" }}
    >
      <div ref={stageRef} className="relative will-change-transform">
        {/* halo: letter-shaped bloom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[80px] mix-blend-screen blur-[12px]"
        >
          <div
            ref={haloRef}
            className="absolute inset-[80px]"
            style={MASK(src)}
          />
        </div>
        {/* rays: wrapper fades with distance, inner layer is letter-shaped */}
        <div
          ref={raysWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen blur-[5px]"
        >
          <div ref={raysRef} className="absolute" style={MASK(src)} />
        </div>
        <img
          src={src}
          alt={alt}
          width={620}
          height={175}
          draggable={false}
          decoding="async"
          fetchPriority="high"
          className={`relative h-auto w-full ${imgClassName}`}
        />
        {/* inner light sweeping across the letters */}
        <div
          ref={innerGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen"
          style={MASK(src)}
        />
      </div>
    </div>
  );
}
