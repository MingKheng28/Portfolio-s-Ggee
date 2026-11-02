import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";
import { ContactForm } from "@/features/portfolio/components/sections/ContactForm";
import type { PortfolioPresentation, PortfolioProfile, SocialLink } from "@/features/portfolio/model";

export function ContactSection({ profile = site.profile, socialLinks = site.socialLinks, presentation }: {
  profile?: PortfolioProfile;
  socialLinks?: SocialLink[];
  presentation?: PortfolioPresentation;
}) {
  const { email } = profile;
  const hasContact = Boolean(email || socialLinks.length);

  return (
    <section className="contact-section" id="contact" aria-labelledby="contact-title">
      <div>
        <p className="eyebrow eyebrow--light">
          <span className="eyebrow__line" aria-hidden="true" />
          {copy.contact.eyebrow}
        </p>
        <h2 id="contact-title">{presentation?.contactIntro || copy.contact.title}</h2>
      </div>
      <div className="contact-section__reach">
        {hasContact ? (
          <div className="contact-section__links">
            {email && (
              <a className="contact-email" href={"mailto:" + email}>
                <span>{copy.contact.emailLabel}</span>
                <strong>{email}</strong>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {socialLinks.map((link) => (
              <a key={link.url} className="social-link" href={link.url} target="_blank" rel="noreferrer">
                {link.label}<span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        ) : (
          <p className="contact-section__empty">{copy.contact.emptyState}</p>
        )}
        <ContactForm />
      </div>
    </section>
  );
}
