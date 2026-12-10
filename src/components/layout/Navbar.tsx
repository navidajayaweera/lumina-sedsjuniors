"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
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
  const [mobileOpen, setMobileOpen] = useState(false);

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

        {/* Right Informational Status Pill */}
        <div className="hidden items-center lg:flex">
          <span className="glass-capsule inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-blue-200">
            <span className="h-2 w-2 rounded-full bg-[#0466C8] shadow-[0_0_10px_rgba(96,165,250,0.9)]" />
            <span>Submissions Open Dec 2</span>
          </span>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
