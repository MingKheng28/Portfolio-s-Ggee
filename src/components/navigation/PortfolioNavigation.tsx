"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";
import GooeyNav from "@/components/navigation/GooeyNav";
import type { PublicNavigationItem } from "@/features/home/config";

const style = {
  "--gn-frame": "rgba(255, 253, 251, 0.88)",
  "--gn-frame-edge": "rgba(88, 15, 37, 0.15)",
  "--gn-frame-highlight": "rgba(255, 255, 255, 0.92)",
  "--gn-frame-shadow": "0 10px 28px -20px rgba(40, 23, 29, 0.4)",
  "--gn-ink": "#6c5b62",
  "--gn-muted": "rgba(108, 91, 98, 0.9)",
  "--gn-font": "clamp(12px, 0.85vw, 14.3px)",
  "--gn-x": "clamp(8px, 0.9vw, 14.3px)",
  "--gn-y": "7.7px",
  "--gn-gap": "2.2px",
  "--gn-pad": "5.5px"
} as CSSProperties & Record<`--gn-${string}`, string>;

function matchesLocation(item: PublicNavigationItem, pathname: string, hash: string) {
  if (item.targetType === "section") return hash !== "" && item.href === hash;
  if (item.href === "/") return pathname === "/" && !hash;
  return (pathname === item.href || pathname.startsWith(`${item.href}/`));
}

function getActiveIndex(items: readonly PublicNavigationItem[], pathname: string, hash = "") {
  // Direct hash hit first, then route match; an anchor-less Home load keeps the first item.
  const hashMatch = items.findIndex((item) => item.targetType === "section" && item.href === hash);
  if (hashMatch >= 0) return hashMatch;
  const routeMatch = items.findIndex((item) => item.targetType === "route" && matchesLocation(item, pathname, hash));
  if (routeMatch >= 0) return routeMatch;
  if (!hash && pathname === "/") return items.findIndex((item) => item.targetType === "section" && item.href === "#top");
  return 0;
}

export function PortfolioNavigation({ items }: { items: readonly PublicNavigationItem[] }) {
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(() => getActiveIndex(items, pathname));

  useEffect(() => {
    const syncActiveItem = () => {
      setActiveIndex(getActiveIndex(items, window.location.pathname, window.location.hash));
    };

    syncActiveItem();
    window.addEventListener("hashchange", syncActiveItem);
    window.addEventListener("popstate", syncActiveItem);

    return () => {
      window.removeEventListener("hashchange", syncActiveItem);
      window.removeEventListener("popstate", syncActiveItem);
    };
  }, [items, pathname]);

  if (items.length === 0) return null;

  return (
    <GooeyNav
      items={items.map((item) => ({
        label: item.label,
        // Home anchors are absolute so the item also works from /projects etc.
        href: item.targetType === "section" ? `/${item.href}` : item.href
      }))}
      activeIndex={Math.min(Math.max(activeIndex, 0), items.length - 1)}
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
