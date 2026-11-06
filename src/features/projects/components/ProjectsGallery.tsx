"use client";

import { useEffect, useRef, useState } from "react";
import { projectArtworkGroups } from "@/features/projects/data/project-artworks";
import BounceCards from "@/features/projects/components/visual/BounceCards";
import CircularCarousel from "@/features/projects/components/visual/CircularCarousel";

const groupCards = projectArtworkGroups.map((group) => ({
  src: group.cover.src,
  alt: `Nhóm ${group.title}`,
  title: group.title
}));

export function ProjectsGallery() {
  const [activeGroupIndex, setActiveGroupIndex] = useState(0);
  const [bounceLayout, setBounceLayout] = useState({ cardSize: 220, spread: 176, height: 297 });
  const [carouselCardWidth, setCarouselCardWidth] = useState(320);
  const bounceFrameRef = useRef<HTMLDivElement>(null);
  const carouselFrameRef = useRef<HTMLDivElement>(null);
  const activeGroup = projectArtworkGroups[activeGroupIndex] ?? projectArtworkGroups[0];
  const groupCarouselCardWidth = activeGroup.id === "boardgame"
    ? Math.max(220, Math.round(carouselCardWidth * 0.77))
    : carouselCardWidth;

  useEffect(() => {
    const bounceFrame = bounceFrameRef.current;
    const carouselFrame = carouselFrameRef.current;
    if (!bounceFrame || !carouselFrame) return undefined;

    const resize = new ResizeObserver(() => {
      const cardSize = Math.min(220, Math.max(97, (bounceFrame.clientWidth - 24) / 2.55));
      setBounceLayout({ cardSize, spread: cardSize * 0.8, height: Math.max(198, cardSize * 1.35) });
      setCarouselCardWidth(Math.min(575, Math.max(253, carouselFrame.clientWidth * 0.6)));
    });

    resize.observe(bounceFrame);
    resize.observe(carouselFrame);
    return () => resize.disconnect();
  }, []);

  return (
    <div className="projects-gallery">
      <div className="projects-gallery__selector">
        <div className="projects-gallery__selection-copy">
          <p className="projects-gallery__eyebrow">
            BỘ SƯU TẬP {String(activeGroupIndex + 1).padStart(2, "0")} / {String(projectArtworkGroups.length).padStart(2, "0")}
          </p>
          <h3>{activeGroup.title}</h3>
          <p className="projects-gallery__description">{activeGroup.description}</p>
          <p className="projects-gallery__hint">Chọn một nhóm ảnh để xem bộ sưu tập tương ứng.</p>
        </div>
        <div className="projects-gallery__bounce-frame" ref={bounceFrameRef}>
          <BounceCards
            images={groupCards}
            ariaLabel="Chọn nhóm tác phẩm"
            selectedIndex={activeGroupIndex}
            onCardClick={setActiveGroupIndex}
            className="projects-gallery__bounce"
            containerWidth={620}
            containerHeight={bounceLayout.height}
            cardSize={bounceLayout.cardSize}
            spread={bounceLayout.spread}
            rotation={6}
            arc={0}
            pushDistance={34}
            hoverScale={1.06}
            bounciness={0.58}
            animationDelay={0.1}
            animationStagger={0.16}
            borderWidth={4}
            borderColor="#fffaf7"
            radius={18}
            shadow
            enableHover
          />
        </div>
      </div>

      <div className="projects-gallery__carousel" ref={carouselFrameRef}>
        <CircularCarousel
          items={activeGroup.items}
          ariaLabel={`Bộ sưu tập ${activeGroup.title}`}
          preset="cylinder"
          intro="rise"
          autoplay="off"
          cardWidth={groupCarouselCardWidth}
          aspectRatio={activeGroup.id === "boardgame" ? 0.82 : 0.72}
          captionSpace={activeGroup.id === "boardgame" ? 90 : undefined}
          gap={34}
          speed={8}
          momentum={0.48}
          parallax={0.12}
          stretch={0.2}
          depthFade={0.32}
          fadeColor="rgb(241 227 229)"
          captions
          className={activeGroup.id === "boardgame" ? "circular-carousel--boardgame" : ""}
        />
      </div>

      <ul className="projects-gallery__artwork-index" aria-label={`Tác phẩm trong bộ sưu tập ${activeGroup.title}`}>
        {activeGroup.items.map((item) => (
          <li key={item.src}>
            <figure>
              <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />
              <figcaption>
                <strong>{item.title}</strong>
                <span>{item.subtitle}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>

      <p className="projects-gallery__live" aria-live="polite" aria-atomic="true">
        Đang xem nhóm {activeGroup.title}.
      </p>
    </div>
  );
}
