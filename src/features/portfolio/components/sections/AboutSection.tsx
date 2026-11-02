"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { copy } from "@/features/portfolio/content/copy";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(value: number) {
  const progress = clamp(value, 0, 1);
  return progress * progress * (3 - 2 * progress);
}

function RevealText({ text }: { text: string }) {
  return (
    <span className="about-panel__word-flow" aria-hidden="true">
      {text.split(/\s+/).map((word, index) => (
        <span className="about-panel__word" key={`${word}-${index}`}>
          {Array.from(word).map((letter, letterIndex) => (
            <span
              className="about-panel__letter"
              data-wave-letter
              key={`${word}-${letterIndex}`}
            >
              {letter}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

export function AboutSection({ biography }: { biography?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const chapters = copy.about.chapters;
  const fullNarrative = biography?.trim() || chapters.map((chapter) => chapter.title.trim()).join(" ");

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!section || !sticky || !track) return;

    const panels = Array.from(track.querySelectorAll<HTMLElement>(".about-panel"));
    const photos = Array.from(sticky.querySelectorAll<HTMLElement>(".about-panel__photo"));
    const narrative = sticky.querySelector<HTMLElement>(".about-section__narrative");
    if (!narrative) return;
    const narrativeLetters = Array.from(
      narrative.querySelectorAll<HTMLElement>("[data-wave-letter]")
    );
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const openingDelay = 0.02;
    const openingRevealDuration = 0.18;
    const openingPauseDuration = 0.1;
    const horizontalStart = openingDelay + openingRevealDuration + openingPauseDuration;
    const progressSmoothingMs = 320;
    const progressEpsilon = 0.0004;
    let frame = 0;
    let displayedProgress = 0;
    let lastFrameTime = 0;
    let hasInitialProgress = false;

    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(animate);
    };

    const animate = (timestamp: number) => {
      frame = 0;
      const stickyTop = Number.parseFloat(
        window.getComputedStyle(section).getPropertyValue("--about-sticky-top")
      ) || 0;
      const travel = Math.max(1, section.offsetHeight - sticky.offsetHeight);
      const targetProgress = reducedMotion.matches
        ? 0
        : clamp((stickyTop - section.getBoundingClientRect().top) / travel, 0, 1);

      if (!hasInitialProgress || reducedMotion.matches) {
        displayedProgress = targetProgress;
        hasInitialProgress = true;
      } else {
        const elapsed = lastFrameTime ? Math.min(timestamp - lastFrameTime, 64) : 16;
        const smoothing = 1 - Math.exp(-elapsed / progressSmoothingMs);
        displayedProgress += (targetProgress - displayedProgress) * smoothing;
        if (Math.abs(targetProgress - displayedProgress) < progressEpsilon) {
          displayedProgress = targetProgress;
        }
      }

      lastFrameTime = timestamp;
      const progress = displayedProgress;
      const trackProgress = reducedMotion.matches
        ? 0
        : clamp((progress - horizontalStart) / (1 - horizontalStart), 0, 1);
      const revealProgress = reducedMotion.matches
        ? 1
        : clamp((progress - openingDelay) / openingRevealDuration, 0, 1);

      section.style.setProperty("--journey-progress", String(trackProgress));
      track.style.setProperty("--track-offset", `${trackProgress * -75}%`);
      const fontSize = Number.parseFloat(window.getComputedStyle(narrative).fontSize) || 64;
      const bandStart = 1 / 7;
      const bandProgressWidth = 5 / 7;
      const bandEnd = bandStart + bandProgressWidth;
      const bandWidth = sticky.clientWidth * bandProgressWidth;
      const edgeInset = fontSize * 0.8;
      const textTravel = Math.max(0, narrative.scrollWidth + edgeInset * 2 - bandWidth);
      narrative.style.setProperty(
        "--narrative-offset",
        `${edgeInset - trackProgress * textTravel}px`
      );
      const revealFront = -0.08 + revealProgress * 1.16;
      const waveAmplitude = 1.8;
      const waveCycles = 1;
      const photoFocusRadius = sticky.clientWidth * 0.19;
      const photoFocusCenter = sticky.getBoundingClientRect().left + sticky.clientWidth / 2;
      const photoSideScale = 0.8;
      const photoCenterScale = 1.815;

      photos.forEach((photo) => {
        const rect = photo.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - photoFocusCenter);
        const focusProgress = clamp(distance / Math.max(1, photoFocusRadius), 0, 1);
        const focusStrength = reducedMotion.matches
          ? 0
          : (1 + Math.cos(Math.PI * focusProgress)) / 2;
        photo.style.setProperty(
          "--photo-focus-scale",
          String(photoSideScale + focusStrength * (photoCenterScale - photoSideScale))
        );
      });

      narrativeLetters.forEach((letter) => {
        const rect = letter.getBoundingClientRect();
        const horizontalProgress =
          (rect.left + rect.width / 2) / Math.max(1, window.innerWidth);
        const curvePosition = clamp(
          (horizontalProgress - bandStart) / bandProgressWidth,
          0,
          1
        );
        const wave = reducedMotion.matches
          ? 0
          : -Math.sin(Math.PI * 2 * waveCycles * curvePosition) * waveAmplitude;
        const amplitudePx = fontSize * waveAmplitude;
        const slope =
          (-amplitudePx * Math.PI * 2 * waveCycles *
            Math.cos(Math.PI * 2 * waveCycles * curvePosition)) /
          Math.max(1, window.innerWidth * bandProgressWidth);
        const angle = reducedMotion.matches ? 0 : (Math.atan(slope) * 180) / Math.PI;
        const fadeWidth = 0.09;
        const bandOpacity =
          smoothstep((horizontalProgress - bandStart) / fadeWidth) *
          smoothstep((bandEnd - horizontalProgress) / fadeWidth);
        const revealOpacity = reducedMotion.matches
          ? 1
          : clamp(1 + (revealFront - curvePosition) / 0.08, 0, 1);
        const openingColorStrength = clamp(1.08 - revealFront + curvePosition, 0, 1);
        const colorStrength = trackProgress === 0 ? openingColorStrength : curvePosition;

        letter.style.setProperty("--letter-wave", `${wave}em`);
        letter.style.setProperty("--letter-wave-angle", `${angle}deg`);
        letter.style.setProperty("--letter-red-strength", `${Math.round(colorStrength * 100)}%`);
        letter.style.setProperty(
          "--letter-reveal-opacity",
          String(revealOpacity * bandOpacity)
        );
      });

      const nextIndex = reducedMotion.matches
        ? 0
        : Math.min(panels.length - 1, Math.round(trackProgress * (panels.length - 1)));
      if (activeIndexRef.current !== nextIndex) {
        activeIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
      }

      if (!reducedMotion.matches && Math.abs(targetProgress - displayedProgress) >= progressEpsilon) {
        frame = window.requestAnimationFrame(animate);
      }
    };

    const scheduleUpdate = () => update();
    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(section);
    resizeObserver.observe(sticky);
    reducedMotion.addEventListener("change", scheduleUpdate);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      reducedMotion.removeEventListener("change", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  return (
    <section
      className="about-section"
      id="about"
      aria-labelledby="about-title"
      ref={sectionRef}
    >
      <h2 className="sr-only" id="about-title">{copy.about.title}</h2>
      <div className="about-section__sticky" ref={stickyRef}>
        <div className="about-section__track" ref={trackRef}>
          {chapters.map((chapter, index) => (
            <article className={`about-panel about-panel--${index + 1}`} key={chapter.stage}>
              {chapters.map((photo, photoIndex) => (
                <figure
                  className={`about-panel__photo about-panel__photo--${photoIndex + 1}`}
                  key={photo.image}
                  aria-hidden="true"
                >
                  <span className="about-panel__photo-image">
                    <Image
                      src={photo.image}
                      alt=""
                      fill
                      priority={index === 0 && photoIndex === 0}
                      sizes="(max-width: 560px) 18vw, (max-width: 760px) 17vw, 200px"
                    />
                  </span>
                </figure>
              ))}
            </article>
          ))}
        </div>

        <div className="about-section__narrative-window" aria-hidden="true">
          <h3 className="about-section__narrative">
            <RevealText text={fullNarrative} />
          </h3>
        </div>
        <p className="sr-only">{fullNarrative}</p>

        <div className="about-section__chapter-note" aria-live="polite" aria-atomic="true">
          <p className="about-panel__eyebrow">
            <span className="about-panel__index">0{activeIndex + 1}</span>
            <span>{chapters[activeIndex].stage}</span>
          </p>
          <p className="about-panel__copy">{chapters[activeIndex].description}</p>
        </div>

        <div className="about-section__hud">
          <span className="about-section__label">{copy.about.eyebrow}</span>
          <span className="about-section__counter" aria-live="polite" aria-atomic="true">
            <span>0{activeIndex + 1}</span>
            <span className="about-section__counter-divider">/</span>
            <span>0{chapters.length}</span>
          </span>
        </div>

        <p className="about-section__hint" aria-hidden="true">
          {activeIndex === chapters.length - 1 ? "Ảnh minh họa · Có thể thay thế" : "Cuộn để tiếp tục"}
        </p>
        <div
          className="about-section__progress"
          role="progressbar"
          aria-label="Tiến trình hành trình"
          aria-valuemin={1}
          aria-valuemax={chapters.length}
          aria-valuenow={activeIndex + 1}
        >
          <span />
        </div>
      </div>
    </section>
  );
}
