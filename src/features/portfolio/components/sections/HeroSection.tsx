import Image from "next/image";
import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";
import { LanyardStage } from "@/features/portfolio/components/visual/LanyardStage";
import Plasma from "@/features/portfolio/components/visual/Plasma";
import { WelcomeLettering, welcomeText } from "@/features/portfolio/components/visual/WelcomeLettering";
import type { PortfolioContent, PortfolioProfile } from "@/features/portfolio/model";

export function HeroSection({ profile = site.profile, lanyard = site.lanyard }: { profile?: PortfolioProfile; lanyard?: PortfolioContent["lanyard"] }) {

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__backdrop" aria-hidden="true">
        <Plasma
          className="hero__plasma"
          color="#ef8db3"
          speed={0.28}
          direction="pingpong"
          scale={1.15}
          twist={0.85}
          wave={0.7}
          softness={0.72}
          shine={0.65}
          brightness={0.82}
          grain={0.018}
          quality={0.58}
          dpr={1}
          mouseInteractive={true}
          fade={0.16}
          opacity={0.58}
          lightMode={true}
        />
      </div>
      <Image
        className="hero__art-object"
        src="/images/hero-watercolor-object.jpg"
        alt=""
        aria-hidden="true"
        width={448}
        height={1088}
        sizes="(max-width: 760px) 30vw, 24vw"
        priority
      />
      <LanyardStage
        frontImage={lanyard.frontImage}
        backImage={lanyard.backImage}
        strapImage={lanyard.strapImage}
      />
      <div className="hero__inner">
        <div className="hero__copy">
          <h1
            id="hero-title"
            className="hero__welcome-title"
            aria-label={welcomeText}
            data-welcome-target="true"
          >
            <WelcomeLettering />
          </h1>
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
