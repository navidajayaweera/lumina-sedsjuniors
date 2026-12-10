"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  X,
  FolderCheck,
  LogIn,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useLumina } from "@/lib/data/store";
import { FLUID_EASE } from "@/components/motion/MotionPrimitives";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/overview", label: "Overview" },
  { href: "/rules", label: "Rules" },
  { href: "/gallery", label: "Gallery" },
  { href: "/team", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    userRole,
    setDrawerOpen,
    mySubmissions,
    signOut,
  } = useLumina();
  const [mobileOpen, setMobileOpen] = useState(false);

  const myCount = mySubmissions.filter((s) => s.status !== "WITHDRAWN").length;
  const isStaff = userRole === "admin" || userRole === "judge";

  return (
    <header className="sticky top-0 z-40 px-4 py-5 sm:px-6">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-5">
        {/* Left Brand Lockup */}
        <Link href="/" className="group flex items-center gap-3">
          <img
            src="/logos/lumina-logo.png"
            alt="Lumina '26"
            className="h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] sm:h-11"
          />
          <span className="hidden text-xs font-medium tracking-wide text-slate-400 sm:inline">
            seds{" "}
            <span className="bg-gradient-to-r from-red-500 to-fuchsia-500 bg-clip-text font-semibold text-transparent">
              Juniors
            </span>
          </span>
        </Link>

        {/* Floating Center Capsule */}
        <nav
          aria-label="Primary navigation"
          className="glass-capsule hidden items-center gap-1.5 rounded-full p-2 lg:flex"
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
                className={`relative rounded-full px-5 py-2 text-sm font-medium transition-all duration-300 ${
                  active ? "text-white" : "text-slate-300 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="apple-nav-pill"
                    transition={{ duration: 0.32, ease: FLUID_EASE }}
                    className="glass-pill-active absolute inset-0 rounded-full"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              {isStaff && (
                <Link
                  href="/admin"
                  className="glass-capsule inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-blue-200 transition-all duration-300 hover:border-blue-300/45 hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Committee</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="glass-capsule inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-slate-200 transition-all duration-300 hover:border-blue-300/35 hover:text-white"
              >
                <FolderCheck className="h-4 w-4 text-blue-300" />
                <span>My Entries</span>
                {myCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-blue-300">
                    {myCount}
                  </span>
                )}
              </button>

              <Link
                href="/submit"
                className="cta-primary inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                Submit
              </Link>

              <button
                type="button"
                onClick={() => void signOut()}
                title={`Signed in as ${user.email ?? "account"} — Sign out`}
                aria-label="Sign out"
                className="glass-capsule flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition-all duration-300 hover:border-rose-300/40 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="glass-capsule inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-slate-200 transition-all duration-300 hover:border-blue-300/35 hover:text-white"
              >
                <LogIn className="h-4 w-4 text-blue-300" />
                <span>Sign In</span>
              </Link>

              <Link
                href="/submit"
                className="cta-primary inline-flex items-center rounded-full px-6 py-2.5 text-sm font-semibold"
              >
                Submit
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/submit"
            className="cta-primary rounded-full px-4 py-1.5 text-xs font-semibold"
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
            transition={{ duration: 0.25, ease: FLUID_EASE }}
            className="glass-capsule mx-auto mt-3 max-w-[1280px] overflow-hidden rounded-3xl p-4 lg:hidden"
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
              {isStaff && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-2xl px-4 py-3 text-sm font-medium text-blue-200 hover:bg-white/5"
                >
                  Committee Portal
                </Link>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-blue-200/10 pt-3">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setDrawerOpen(true);
                    }}
                    className="glass-subtle flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-medium text-slate-200"
                  >
                    <FolderCheck className="h-3.5 w-3.5 text-blue-300" />
                    My Entries ({myCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void signOut();
                    }}
                    className="glass-subtle flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-medium text-rose-200"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="glass-subtle flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-medium text-slate-200"
                  >
                    <LogIn className="h-3.5 w-3.5 text-blue-300" />
                    Sign In
                  </Link>
                  <Link
                    href="/submit"
                    onClick={() => setMobileOpen(false)}
                    className="cta-primary flex items-center justify-center rounded-full py-2.5 text-xs font-semibold"
                  >
                    Submit Entry
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
