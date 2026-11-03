import type { PortfolioContent } from "@/features/portfolio/model";

/**
 * Local content source for the initial portfolio.
 * Replace the clearly marked profile fields with verified personal information.
 * Do not publish illustrative or confidential project details as real work.
 */
export const site: PortfolioContent = {
  profile: {
    displayName: "Tên của bạn",
    role: "",
    headline: "Portfolio cá nhân",
    introduction: "",
    biography: "",
    email: "",
    location: ""
  },
  lanyard: {
    frontImage: "/images/lanyard-card-front.svg",
    backImage: "/images/lanyard-card-back.svg",
    strapImage: "/images/lanyard-strap.svg",
    // Optional real portrait for the circular window in the default front design.
    // Leave empty to keep the abstract artwork; never use an invented student photo.
    portraitImage: ""
  },
  projects: [],
  certificates: [],
  capabilities: [],
  experiences: [],
  socialLinks: [],
  services: [],
  processSteps: [],
  faqs: []
};
