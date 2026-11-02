import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";

export function ExperienceSection({ experiences = site.experiences }: { experiences?: typeof site.experiences }) {
  if (!experiences.length) return null;

  return (
    <section className="content-section experience-section" id="experience" aria-labelledby="experience-title">
      <div className="section-label">
        <span>{copy.experience.eyebrow}</span>
      </div>
      <div className="section-content">
        <h2 id="experience-title">{copy.experience.title}</h2>
        <div className="experience-list">
          {experiences.map((experience) => (
            <article className="experience-item" key={experience.organization + experience.role}>
              <div>
                <h3>{experience.role}</h3>
                <p>{experience.organization}</p>
              </div>
              <div className="experience-item__details">
                <span>{experience.period}</span>
                {experience.description && <p>{experience.description}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
