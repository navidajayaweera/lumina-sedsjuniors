import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Sparkles,
  Users,
} from "lucide-react";
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { HeroAuroraStage } from "@/components/home/HeroAuroraStage";
import { ProcessSpotlight } from "@/components/home/ProcessSpotlight";
import { TabbedFaq } from "@/components/home/TabbedFaq";

const PILLAR_CARDS = [
  {
    href: "/rules?track=young#tracks",
    icon: Sparkles,
    title: "Young Competition (Under 18)",
    summary:
      "Exclusively for Sri Lankan participants aged 18 or below as of December 31, 2026, evaluated together in a single judging pool.",
  },
  {
    href: "/rules?track=open#tracks",
    icon: Users,
    title: "Open Competition",
    summary:
      "Open to all Sri Lankan citizens across Deep Sky, Solar System, Nightscapes, and People & Space, with up to 3 entries per category.",
  },
  {
    href: "/rules#special-awards",
    icon: Award,
    title: "Special Awards",
    summary:
      "Opt in on the submission form for Most Popular Photograph, Best Mobile Photograph, and Best Astroprocessor of the Year.",
  },
];

export default function HomePage() {
  return (
    <div className="pb-4">
      {/* 1. Nocturnal Cobalt Aurora Hero + Dec 14 Submissions Countdown */}
      <HeroAuroraStage />

      {/* 2. 3-Card Competition Pillars Row */}
      <section id="about" className="scroll-mt-24 mx-auto max-w-[1160px] px-4 py-20 sm:px-6">
        <FadeIn className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              An initiative for everyone{" "}
              <span className="text-[#7E98B8]">
                who has ever captured the night sky.
              </span>
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#9FB5D1] lg:col-span-5 lg:text-right">
            Whether taken on a phone or a telescope, Lumina &apos;26 welcomes
            every Sri Lankan stargazer to share their view of the cosmos.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PILLAR_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <StaggerItem key={card.href}>
                <Link
                  href={card.href}
                  className="card-spotlight-hover group flex h-full flex-col justify-between rounded-3xl p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="icon-glass flex h-11 w-11 items-center justify-center rounded-2xl text-blue-200 transition-colors duration-300 group-hover:border-blue-200/40 group-hover:bg-white/15 group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#647D9E] transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-200" />
                    </div>

                    <h3 className="mt-6 text-base font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#9FB5D1] transition-colors duration-300 group-hover:text-blue-100/80">
                      {card.summary}
                    </p>
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </section>

      {/* 3. 3-Step Interactive Competition Journey & Real Spec Sheet */}
      <ProcessSpotlight />

      {/* 4. Categorized Numbered FAQ */}
      <TabbedFaq />
    </div>
  );
}
