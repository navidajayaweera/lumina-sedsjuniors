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

/**
 * LUMINA wordmark with a cursor-reactive luminous glow.
 * Every effect layer is masked by the logo's own alpha, so light, rays and halo
 * follow the letter shapes (never a rectangle). Rays radiate from the cursor,
 * intensity rises as the cursor approaches, and everything drifts gently.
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
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const innerGlow = innerGlowRef.current;
    const halo = haloRef.current;
    const raysWrap = raysWrapRef.current;
    const rays = raysRef.current;
    const img = imgRef.current;
    if (!wrap || !stage || !innerGlow || !halo || !raysWrap || !rays || !img) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 1;
    let h = 1;
    let left = 0;
    let top = 0;
    let pad = 0;
    const measure = () => {
      const r = wrap.getBoundingClientRect();
      w = r.width || 1;
      h = r.height || 1;
      left = r.left;
      top = r.top;
      // oversize the rays canvas so its radial fade mask never clips the glow
      pad = Math.round(Math.max(w, h) * 0.45);
      raysWrap.style.inset = `${-pad}px`;
      rays.style.inset = `${pad}px`;
    };
    measure();

    // target + smoothed state
    const t = { x: w * 0.5, y: h * 0.5, near: 0, hasPointer: false };
    const s = { x: w * 0.5, y: h * 0.5, near: 0, speed: 0 };
    let lastX = 0;
    let lastY = 0;
    let rafId = 0;
    let visible = true;

    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - left;
      const dy = e.clientY - top;
      // distance from pointer to the logo box (0 when inside)
      const ex = Math.max(0, -dx, dx - w);
      const ey = Math.max(0, -dy, dy - h);
      const dist = Math.hypot(ex, ey);
      t.x = Math.max(-w * 0.15, Math.min(w * 1.15, dx));
      t.y = Math.max(-h * 0.6, Math.min(h * 1.6, dy));
      t.near = Math.max(0, 1 - dist / 340);
      t.hasPointer = true;
      s.speed = Math.min(1, s.speed + Math.hypot(e.clientX - lastX, e.clientY - lastY) / 90);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onLeave = () => {
      t.near = 0;
    };
    const onScrollResize = () => measure();

    const render = (time: number) => {
      rafId = 0;
      if (!visible) return;

      // smooth follow (fluid lag)
      s.x += (t.x - s.x) * 0.09;
      s.y += (t.y - s.y) * 0.09;
      s.near += (t.near - s.near) * 0.06;
      s.speed *= 0.93;

      const sec = time / 1000;
      // idle breathing keeps the glow alive when the cursor is away
      const breathe = 0.5 + 0.5 * Math.sin(sec * 0.9);
      const ambient = 0.22 + 0.07 * breathe;
      const power = Math.min(1, ambient + s.near * 0.4 + s.speed * 0.15);

      // when no pointer yet, wander the light slowly across the wordmark
      const cx = t.hasPointer ? s.x : w * (0.5 + 0.32 * Math.sin(sec * 0.35));
      const cy = t.hasPointer ? s.y : h * (0.45 + 0.12 * Math.cos(sec * 0.5));

      const ang = sec * 6 + (cx / w) * 40; // slow ray drift
      const cxp = `${cx.toFixed(1)}px`;
      const cyp = `${cy.toFixed(1)}px`;

      // 1) inner light that sweeps over the letters
      innerGlow.style.background = `radial-gradient(circle at ${cxp} ${cyp}, rgba(255,255,255,${(0.4 * power + 0.05).toFixed(3)}) 0px, rgba(147,197,253,${(0.28 * power).toFixed(3)}) ${(w * 0.16).toFixed(0)}px, rgba(4,102,200,0) ${(w * 0.5).toFixed(0)}px)`;
      innerGlow.style.opacity = String(0.55 + 0.45 * power);

      // 2) soft halo hugging the letter shapes
      halo.style.background = `radial-gradient(circle at ${cxp} ${cyp}, rgba(191,219,254,${(0.6 * power).toFixed(3)}) 0px, rgba(59,130,246,${(0.42 * power + 0.06).toFixed(3)}) ${(w * 0.22).toFixed(0)}px, rgba(4,102,200,${(0.22 + 0.1 * breathe).toFixed(3)}) ${(w * 0.7).toFixed(0)}px)`;
      halo.style.opacity = String(0.55 + 0.45 * power);

      // 3) god-rays: streaks of light radiating from the cursor through the letters
      const rayA = (0.32 + 0.4 * power).toFixed(3);
      raysWrap.style.opacity = String(0.15 + 0.6 * power);
      const pcx = `${(cx + pad).toFixed(1)}px`;
      const pcy = `${(cy + pad).toFixed(1)}px`;
      const fade = `radial-gradient(circle at ${pcx} ${pcy}, #000 0px, rgba(0,0,0,0.75) ${(w * 0.25).toFixed(0)}px, transparent ${(w * (0.55 + 0.15 * power)).toFixed(0)}px)`;
      raysWrap.style.webkitMaskImage = fade;
      raysWrap.style.maskImage = fade;
      rays.style.transformOrigin = `${cxp} ${cyp}`;
      rays.style.transform = `scale(${(1.08 + 0.06 * power + 0.015 * Math.sin(sec * 1.3)).toFixed(3)})`;
      rays.style.background = [
        `repeating-conic-gradient(from ${ang.toFixed(1)}deg at ${cxp} ${cyp}, rgba(224,242,254,${rayA}) 0deg, rgba(147,197,253,0) 3deg, rgba(147,197,253,0) 11deg, rgba(224,242,254,${rayA}) 14deg)`,
        `repeating-conic-gradient(from ${(-ang * 0.6 + 7).toFixed(1)}deg at ${cxp} ${cyp}, rgba(96,165,250,${(0.7 * power).toFixed(3)}) 0deg, rgba(96,165,250,0) 5deg, rgba(96,165,250,0) 17deg, rgba(96,165,250,${(0.7 * power).toFixed(3)}) 23deg)`,
      ].join(",");

      // 4) subtle drift of the whole wordmark and its cast shadow, opposite the light
      const nx = (cx / w - 0.5) * 2; // -1..1
      const ny = (cy / h - 0.5) * 2;
      const mx = -nx * 0.8 * (0.4 + s.near);
      const my = -ny * 0.5 * (0.4 + s.near);
      stage.style.transform = `perspective(900px) translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) rotateY(${(nx * 0.5 * s.near).toFixed(2)}deg) rotateX(${(-ny * 0.4 * s.near).toFixed(2)}deg)`;
      const sx = -nx * 4 * (0.3 + s.near);
      const sy = -ny * 3 * (0.3 + s.near);
      img.style.filter = `drop-shadow(${sx.toFixed(1)}px ${sy.toFixed(1)}px ${(16 + 10 * power).toFixed(0)}px rgba(4,102,200,${(0.4 + 0.25 * power).toFixed(2)})) drop-shadow(0 0 ${(10 + 12 * power).toFixed(0)}px rgba(147,197,253,${(0.15 + 0.25 * power).toFixed(2)}))`;

      rafId = requestAnimationFrame(render);
    };

    const start = () => {
      if (!rafId && visible) rafId = requestAnimationFrame(render);
    };

    if (reduced) {
      // static, gentle glow only
      render(0);
      cancelAnimationFrame(rafId);
      rafId = 0;
      return;
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        measure();
        start();
      }
    });
    io.observe(wrap);
    const ro = new ResizeObserver(onScrollResize);
    ro.observe(wrap);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScrollResize, { passive: true });
    window.addEventListener("resize", onScrollResize);
    document.documentElement.addEventListener("mouseleave", onLeave);
    start();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScrollResize);
      window.removeEventListener("resize", onScrollResize);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div ref={stageRef} className="relative will-change-transform">
        {/* halo: letter-shaped bloom */}
        {/* Blur lives on an oversized outer box: CSS applies mask AFTER filter, so blurring
            the masked element itself would clip the glow to the logo rectangle. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[100px] mix-blend-screen blur-[22px]"
        >
          <div
            ref={haloRef}
            className="absolute inset-[100px]"
            style={MASK(src)}
          />
        </div>
        {/* rays: wrapper fades with distance, inner layer is letter-shaped */}
        <div
          ref={raysWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen blur-[6px]"
        >
          <div
            ref={raysRef}
            className="absolute"
            style={MASK(src)}
          />
        </div>
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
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
