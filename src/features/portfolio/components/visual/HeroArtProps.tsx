"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

const DIGITAL_ART_PROPS = [
  {
    name: "digital-stylus",
    src: "/images/props/digital-stylus.png",
    width: 1536,
    height: 1024,
    sizes: "(max-width: 760px) 48vw, (max-width: 1200px) 30vw, 28vw"
  },
  {
    name: "paintbrush",
    src: "/images/props/paintbrush.png",
    width: 1536,
    height: 1024,
    sizes: "(max-width: 760px) 56vw, (max-width: 1200px) 34vw, 30vw"
  },
  {
    name: "artist-palette",
    src: "/images/props/artist-palette.png",
    width: 1536,
    height: 1024,
    sizes: "(max-width: 760px) 54vw, (max-width: 1200px) 34vw, 30vw"
  },
  {
    name: "color-pencils",
    src: "/images/props/color-pencils.png",
    width: 1536,
    height: 1024,
    sizes: "(max-width: 760px) 60vw, (max-width: 1200px) 36vw, 34vw"
  },
  {
    name: "kneaded-eraser",
    src: "/images/props/kneaded-eraser.png",
    width: 1477,
    height: 1065,
    sizes: "(max-width: 760px) 44vw, (max-width: 1200px) 24vw, 22vw"
  },
  {
    name: "paint-tube",
    src: "/images/props/paint-tube.png",
    width: 1536,
    height: 1024,
    sizes: "(max-width: 760px) 60vw, (max-width: 1200px) 32vw, 30vw"
  }
];

export function HeroArtProps() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const hero = layer?.parentElement;
    if (!layer || !hero) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const heroTop = hero.getBoundingClientRect().top + window.scrollY;
        const scrollWithinHero = Math.max(0, Math.min(hero.offsetHeight, window.scrollY - heroTop));
        const drift = reducedMotion.matches ? 0 : scrollWithinHero * (2 / 3);
        layer.style.setProperty("--hero-props-drift", `${drift}px`);
      });
    };

    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(hero);
    reducedMotion.addEventListener("change", update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      reducedMotion.removeEventListener("change", update);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="hero__props" ref={layerRef} aria-hidden="true">
      {DIGITAL_ART_PROPS.map((prop) => (
        <Image
          key={prop.name}
          className={`hero__props-asset hero__props-asset--${prop.name}`}
          src={prop.src}
          alt=""
          width={prop.width}
          height={prop.height}
          sizes={prop.sizes}
        />
      ))}
    </div>
  );
}
