"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const WarpText = dynamic(() => import("@/components/effects/WarpText"), {
  ssr: false
});

const INTRO_DURATION_MS = 2_800;
const EXIT_DURATION_MS = 700;

export function PortfolioIntro() {
  const pathname = usePathname();
  const [isLeaving, setIsLeaving] = useState(false);
  const [isGone, setIsGone] = useState(false);

  useEffect(() => {
    if (pathname !== "/") {
      setIsGone(true);
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const introDuration = reduceMotion ? 1_200 : INTRO_DURATION_MS;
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
      <div className="portfolio-intro__content">
        <WarpText
          text="Welcome to my Portfolio Website"
          warpStrength={0.055}
          warpScale={1.45}
          speed={0.42}
          lens="bulge"
          pointerInfluence={0.38}
          pointerStrength={0.3}
          refraction={0.015}
          chromatic={0.2}
          idleDrift={0.12}
          ripple={false}
          clickRipple={false}
          intro
          fontSize="clamp(2.5rem, 7.2vw, 6.5rem)"
          fontWeight={500}
          fontFamily="var(--font-newsreader), Georgia, serif"
          letterSpacing="-0.045em"
          className="portfolio-intro__title"
          style={{ height: "clamp(120px, 22vw, 240px)" }}
        />
      </div>
    </div>
  );
}
