"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

export function DecorativeParallax() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const main = layer?.parentElement;
    const hero = main?.querySelector<HTMLElement>(".hero");
    const projects = main?.querySelector<HTMLElement>("#projects");
    if (!layer || !main || !hero || !projects) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const mainTop = main.getBoundingClientRect().top + window.scrollY;
        const projectsTop = projects.getBoundingClientRect().top + window.scrollY - mainTop;
        const heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;
        const projectsBottom = projects.getBoundingClientRect().bottom + window.scrollY;
        const distance = Math.max(0, Math.min(1800, window.scrollY - heroBottom));
        const fadeStart = Math.max(heroBottom, projectsBottom - window.innerHeight * 0.5);
        const fadeEnd = Math.max(fadeStart + 1, projectsBottom - window.innerHeight * 0.05);
        const fade = Math.max(0, Math.min(1, (window.scrollY - fadeStart) / (fadeEnd - fadeStart)));

        layer.style.setProperty("--projects-offset", `${projectsTop}px`);
        layer.style.setProperty(
          "--parallax-distance",
          reducedMotion.matches ? "0px" : `${distance}px`
        );
        layer.style.opacity = String(1 - fade);
      });
    };

    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(main);
    resizeObserver.observe(hero);
    resizeObserver.observe(projects);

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
    <div className="decorative-parallax" ref={layerRef} aria-hidden="true">
      <Image
        className="decorative-parallax__asset decorative-parallax__asset--glass"
        src="/images/lanyard-prop-glass-bloom.png"
        alt=""
        width={900}
        height={900}
        sizes="(max-width: 560px) 42vw, (max-width: 1024px) 28vw, 22vw"
      />
      <Image
        className="decorative-parallax__asset decorative-parallax__asset--ribbon"
        src="/images/lanyard-prop-satin-ribbon.png"
        alt=""
        width={900}
        height={900}
        sizes="(max-width: 560px) 88vw, (max-width: 1024px) 48vw, 38vw"
      />
    </div>
  );
}
