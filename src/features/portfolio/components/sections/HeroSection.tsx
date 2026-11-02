import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";
import { LanyardStage } from "@/features/portfolio/components/visual/LanyardStage";
import type { PortfolioPresentation, PortfolioProfile } from "@/features/portfolio/model";

export function HeroSection({ profile = site.profile, presentation }: { profile?: PortfolioProfile; presentation?: PortfolioPresentation }) {
  const isDefaultHeadline = profile.headline === copy.brand;
  const hasHeroTitle = Boolean(presentation?.heroTitle || presentation?.heroEmphasis);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <LanyardStage
        frontImage={site.lanyard.frontImage}
        backImage={site.lanyard.backImage}
        portraitImage={site.lanyard.portraitImage}
        strapImage={site.lanyard.strapImage}
      />
      <div className="hero__inner">
        <div className="hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__line" aria-hidden="true" />
            {presentation?.heroEyebrow || profile.role || copy.hero.eyebrow}
          </p>
          <h1 id="hero-title">
            {isDefaultHeadline && hasHeroTitle ? (
              <>
                <span>{presentation?.heroTitle || copy.hero.fallbackHeadline.lead}</span>
                <em>{presentation?.heroEmphasis || copy.hero.fallbackHeadline.accent}</em>
              </>
            ) : isDefaultHeadline ? (
              <>
                <span>{copy.hero.fallbackHeadline.lead}</span>
                <em>{copy.hero.fallbackHeadline.accent}</em>
              </>
            ) : profile.headline}
          </h1>
          <p className="hero__intro">
            {profile.introduction || copy.hero.fallbackIntroduction}
          </p>
          <div className="hero__actions">
            <a className="button button--dark" href="#projects">
              {copy.hero.projectsCta}<span aria-hidden="true">↗</span>
            </a>
            {profile.email && (
              <a className="text-link" href={`mailto:${profile.email}`}>
                {copy.hero.contactCta}<span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
