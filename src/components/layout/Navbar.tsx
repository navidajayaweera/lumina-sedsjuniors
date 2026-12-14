"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FolderCheck, Menu, X } from "lucide-react";
import { useLumina } from "@/lib/data/store";
import {
  INDICATOR_TRANSITION,
  PANEL_TRANSITION,
} from "@/components/motion/MotionPrimitives";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/overview", label: "Overview" },
  { href: "/rules", label: "Rules" },
  { href: "/gallery", label: "Gallery" },
  { href: "/team", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, mySubmissions } = useLumina();
  const [mobileOpen, setMobileOpen] = useState(false);

  const myCount = useMemo(
    () => mySubmissions.filter((s) => s.status !== "WITHDRAWN").length,
    [mySubmissions]
  );

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 px-4 py-5 sm:px-6">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 xl:grid xl:grid-cols-[1fr_auto_1fr]">
        {/* Left Brand Lockup */}
        <Link href="/" className="group flex items-center xl:justify-self-start">
          <img
            src="/logos/lumina-logo.webp"
            alt="Lumina '26"
            width={156}
            height={44}
            decoding="async"
            className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] lg:h-11"
          />
        </Link>

        {/* Floating Center Capsule */}
        <nav
          aria-label="Primary navigation"
          className="glass-capsule hidden items-center gap-1 rounded-full p-2 lg:flex xl:gap-1.5 xl:justify-self-center"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 xl:px-5 ${
                  active ? "text-white" : "text-slate-300 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="apple-nav-pill"
                    transition={INDICATOR_TRANSITION}
                    className="glass-pill-active absolute inset-0 rounded-full"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2 lg:flex xl:gap-2.5 xl:justify-self-end">
          {user ? (
            <>
              <Link
                href="/submissions"
                className={`glass-interactive inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-medium leading-none ${
                  pathname.startsWith("/submissions")
                    ? "border-blue-300/50 text-white"
                    : "text-slate-200 hover:text-white"
                }`}
              >
                <FolderCheck className="h-4 w-4 shrink-0 text-blue-300" />
                <span>My Submissions</span>
                {myCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-blue-300">
                    {myCount}
                  </span>
                )}
              </Link>

              <Link
                href="/submit"
                className="cta-primary inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 text-sm font-semibold leading-none"
              >
                Submit
              </Link>
            </>
          ) : (
            <Link
              href="/login?next=/submit"
              className="cta-primary inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 text-sm font-semibold leading-none"
            >
              Submit
            </Link>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href={user ? "/submit" : "/login?next=/submit"}
            className="cta-primary inline-flex h-10 items-center justify-center rounded-full px-4 text-xs font-semibold"
          >
            Submit
          </Link>
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
            className="glass-capsule flex h-10 w-10 items-center justify-center rounded-full text-slate-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Rounded Mobile Floating Glass Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={PANEL_TRANSITION}
            className="absolute inset-x-4 top-[calc(100%-0.5rem)] z-50 mx-auto max-w-[1280px] overflow-hidden rounded-3xl border border-white/10 bg-[#030a1c]/95 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-md sm:inset-x-6 lg:hidden"
          >
            <div className="space-y-1">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-blue-400/15 text-white"
                        : "text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-blue-200/10 pt-3">
              {user ? (
                <>
                  <Link
                    href="/submissions"
                    onClick={() => setMobileOpen(false)}
                    className="glass-interactive flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full text-xs font-medium leading-none text-slate-200 hover:text-white"
                  >
                    <FolderCheck className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                    My Submissions ({myCount})
                  </Link>
                  <Link
                    href="/submit"
                    onClick={() => setMobileOpen(false)}
                    className="cta-primary flex h-10 items-center justify-center whitespace-nowrap rounded-full text-xs font-semibold leading-none"
                  >
                    Submit
                  </Link>
                </>
              ) : (
                <Link
                  href="/login?next=/submit"
                  onClick={() => setMobileOpen(false)}
                  className="cta-primary col-span-2 flex h-10 items-center justify-center whitespace-nowrap rounded-full text-xs font-semibold leading-none"
                >
                  Submit
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
