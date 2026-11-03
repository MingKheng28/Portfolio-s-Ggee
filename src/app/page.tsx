import { Fragment, type ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CertificatesSection } from "@/features/certificates/components/CertificatesSection";
import { getHomeViewConfig } from "@/features/home/server/home-config";
import type { HomeSectionKey } from "@/features/home/config";
import { AboutSection } from "@/features/portfolio/components/sections/AboutSection";
import { CapabilitiesSection } from "@/features/portfolio/components/sections/CapabilitiesSection";
import { ContactSection } from "@/features/portfolio/components/sections/ContactSection";
import { ExperienceSection } from "@/features/portfolio/components/sections/ExperienceSection";
import { FaqSection } from "@/features/portfolio/components/sections/FaqSection";
import { HeroSection } from "@/features/portfolio/components/sections/HeroSection";
import { ProcessSection } from "@/features/portfolio/components/sections/ProcessSection";
import { ServicesSection } from "@/features/portfolio/components/sections/ServicesSection";
import { VisualInterlude } from "@/features/portfolio/components/sections/VisualInterlude";
import { ProjectsSection } from "@/features/projects/components/ProjectsSection";
import { getPortfolioContent } from "@/features/portfolio/data/portfolio";

export const dynamic = "force-dynamic";

/**
 * Static map from the allowlisted section key to its component and data.
 * The database only decides order and visibility — it never selects
 * components, modules or SQL.
 */
function renderSection(key: HomeSectionKey, content: Awaited<ReturnType<typeof getPortfolioContent>>): ReactNode {
  switch (key) {
    case "hero":
      return <HeroSection profile={content.profile} presentation={content.presentation} lanyard={content.lanyard} />;
    case "about":
      return <AboutSection biography={content.profile.biography} />;
    case "projects":
      return <div className="content-wrap"><ProjectsSection projects={content.projects} intro={content.presentation?.workIntro} /></div>;
    case "capabilities":
      return <div className="content-wrap"><CapabilitiesSection capabilities={content.capabilities} /></div>;
    case "services":
      return <div className="content-wrap"><ServicesSection services={content.services} presentation={content.presentation} /></div>;
    case "process":
      return <div className="content-wrap"><ProcessSection steps={content.processSteps} /></div>;
    case "experience":
      return <div className="content-wrap"><ExperienceSection experiences={content.experiences} /></div>;
    case "certificates":
      return <div className="content-wrap"><CertificatesSection certificates={content.certificates} /></div>;
    case "faq":
      return <div className="content-wrap"><FaqSection faqs={content.faqs} /></div>;
    case "visual-interlude":
      return <VisualInterlude />;
    case "contact":
      return <ContactSection profile={content.profile} socialLinks={content.socialLinks} presentation={content.presentation} />;
  }
}

export default async function HomePage() {
  const [content, homeConfig] = await Promise.all([getPortfolioContent(), getHomeViewConfig()]);

  return (
    <>
      <SiteHeader overlay />
      <main id="main-content">
        {homeConfig.sections.map((section) => (
          <Fragment key={section.key}>{renderSection(section.key, content)}</Fragment>
        ))}
      </main>
      <SiteFooter profile={content.profile} />
    </>
  );
}
