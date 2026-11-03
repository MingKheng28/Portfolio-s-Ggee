import type { PublicCertificate } from "@/features/certificates/model";
import type { Project } from "@/features/projects/model";

export type SocialLink = {
  label: string;
  url: string;
};

export type Experience = {
  organization: string;
  role: string;
  period: string;
  description?: string;
};

export type Service = {
  title: string;
  description: string;
};

export type ProcessStep = {
  title: string;
  detail: string;
};

export type PortfolioFaq = {
  question: string;
  answer: string;
};

export type PortfolioProfile = {
  displayName: string;
  role?: string;
  headline: string;
  introduction?: string;
  biography?: string;
  email?: string;
  location?: string;
  seoTitle?: string;
  seoDescription?: string;
};

export type PortfolioPresentation = {
  heroEyebrow?: string;
  heroTitle?: string;
  heroEmphasis?: string;
  workIntro?: string;
  servicesIntro?: string;
  contactIntro?: string;
};

export type PortfolioContent = {
  profile: PortfolioProfile;
  lanyard: {
    frontImage: string;
    backImage: string;
    strapImage: string;
    portraitImage?: string;
    logoImage?: string;
  };
  projects: Project[];
  certificates: PublicCertificate[];
  capabilities: string[];
  experiences: Experience[];
  socialLinks: SocialLink[];
  services?: Service[];
  processSteps?: ProcessStep[];
  faqs?: PortfolioFaq[];
  presentation?: PortfolioPresentation;
};
