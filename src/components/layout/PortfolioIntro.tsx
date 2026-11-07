"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { WelcomeLettering } from "@/features/portfolio/components/visual/WelcomeLettering";

const INTRO_DURATION_MS = 1_350;
const EXIT_DURATION_MS = 900;

export function PortfolioIntro() {
  const pathname = usePathname();
  const [isLeaving, setIsLeaving] = useState(false);
  const [isGone, setIsGone] = useState(false);
  const [targetTransform, setTargetTransform] = useState<CSSProperties>({});

  useEffect(() => {
    if (pathname !== "/") {
      setIsGone(true);
      return;
    }

    const introTitle = document.querySelector<HTMLElement>(
      ".portfolio-intro__content"
    );
    const heroTitle = document.querySelector<HTMLElement>(
      "[data-welcome-target='true']"
    );
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (introTitle && heroTitle && !reduceMotion) {
      const start = introTitle.getBoundingClientRect();
      const target = heroTitle.getBoundingClientRect();
      setTargetTransform({
        "--intro-x": `${target.left + target.width / 2 - (start.left + start.width / 2)}px`,
        "--intro-y": `${target.top + target.height / 2 - (start.top + start.height / 2)}px`,
        "--intro-scale-x": String(target.width / Math.max(start.width, 1)),
        "--intro-scale-y": String(target.height / Math.max(start.height, 1))
      } as CSSProperties);
    }

    const introDuration = reduceMotion ? 950 : INTRO_DURATION_MS;
    const exitDuration = reduceMotion ? 40 : EXIT_DURATION_MS;
    const leaveTimer = window.setTimeout(
      () => setIsLeaving(true),
      introDuration
    );
    const removeTimer = window.setTimeout(
      () => setIsGone(true),
      introDuration + exitDuration
    );

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, [pathname]);

  if (pathname !== "/" || isGone) return null;

  return (
    <div
      className="portfolio-intro"
      data-state={isLeaving ? "leaving" : "visible"}
      aria-hidden="true"
    >
      <div className="portfolio-intro__veil" />
      <div className="portfolio-intro__content" style={targetTransform}>
        <WelcomeLettering className="welcome-lettering--intro" />
      </div>
    </div>
  );
}
