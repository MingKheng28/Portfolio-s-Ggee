import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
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

export default async function HomePage() {
  const content = await getPortfolioContent();

  return (
    <>
      <SiteHeader overlay />
      <main id="main-content">
        <HeroSection profile={content.profile} presentation={content.presentation} lanyard={content.lanyard} />
        <AboutSection biography={content.profile.biography} />
        <div className="content-wrap">
          <ProjectsSection projects={content.projects} intro={content.presentation?.workIntro} />
          <CapabilitiesSection capabilities={content.capabilities} />
          <ServicesSection services={content.services} presentation={content.presentation} />
          <ProcessSection steps={content.processSteps} />
          <ExperienceSection experiences={content.experiences} />
          <FaqSection faqs={content.faqs} />
        </div>
        <VisualInterlude />
        <ContactSection profile={content.profile} socialLinks={content.socialLinks} presentation={content.presentation} />
      </main>
      <SiteFooter />
    </>
  );
}
