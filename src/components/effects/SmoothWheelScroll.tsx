"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export function SmoothWheelScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      anchors: { offset: -128 },
      autoRaf: true,
      lerp: 0.075,
      respectReducedMotion: true,
      smoothWheel: true,
      stopInertiaOnNavigate: true,
      syncTouch: false,
      wheelMultiplier: 0.9
    });

    return () => lenis.destroy();
  }, []);

  return null;
}
