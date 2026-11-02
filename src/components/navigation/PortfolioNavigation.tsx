"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";
import GooeyNav from "@/components/navigation/GooeyNav";
import { copy } from "@/features/portfolio/content/copy";

const items = [
  { label: copy.navigation.home, href: "/#top" },
  { label: copy.navigation.about, href: "/#about" },
  { label: copy.navigation.work, href: "/projects" },
  { label: copy.navigation.contact, href: "/#contact" }
];

const style = {
  "--gn-frame": "rgba(255, 253, 251, 0.88)",
  "--gn-frame-edge": "rgba(88, 15, 37, 0.15)",
  "--gn-frame-highlight": "rgba(255, 255, 255, 0.92)",
  "--gn-frame-shadow": "0 10px 28px -20px rgba(40, 23, 29, 0.4)",
  "--gn-ink": "#6c5b62",
  "--gn-muted": "rgba(108, 91, 98, 0.9)",
  "--gn-font": "14.3px",
  "--gn-x": "14.3px",
  "--gn-y": "7.7px",
  "--gn-gap": "2.2px",
  "--gn-pad": "5.5px"
} as CSSProperties & Record<`--gn-${string}`, string>;

function getActiveIndex(pathname: string, hash = "") {
  if (hash === "#about") return 1;
  if (pathname.startsWith("/projects")) return 2;
  if (hash === "#contact") return 3;
  return 0;
}

export function PortfolioNavigation() {
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(() => getActiveIndex(pathname));

  useEffect(() => {
    const syncActiveItem = () => {
      setActiveIndex(getActiveIndex(window.location.pathname, window.location.hash));
    };

    syncActiveItem();
    window.addEventListener("hashchange", syncActiveItem);
    window.addEventListener("popstate", syncActiveItem);

    return () => {
      window.removeEventListener("hashchange", syncActiveItem);
      window.removeEventListener("popstate", syncActiveItem);
    };
  }, [pathname]);

  return (
    <GooeyNav
      items={items}
      activeIndex={activeIndex}
      onChange={(index: number) => setActiveIndex(index)}
      theme="light"
      color="#580f25"
      activeTextColor="#faf7f3"
      colors={["#c51e3a", "#580f25"]}
      size="sm"
      frame
      particleCount={8}
      spread={36}
      animationTime={420}
      timeVariance={160}
      gooeyness={0.45}
      wobble={0.3}
      hoverEffect
      className="site-gooey-nav"
      style={style}
    />
  );
}
