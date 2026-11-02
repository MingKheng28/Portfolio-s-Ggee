import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";

export function CapabilitiesSection({ capabilities = site.capabilities }: { capabilities?: string[] }) {
  if (!capabilities.length) return null;

  return (
    <section className="content-section capabilities-section" id="capabilities" aria-labelledby="capabilities-title">
      <div className="section-label">
        <span>{copy.capabilities.eyebrow}</span>
      </div>
      <div className="section-content">
        <h2 id="capabilities-title">{copy.capabilities.title}</h2>
        <ul className="capability-list">
          {capabilities.map((capability) => <li key={capability}>{capability}</li>)}
        </ul>
      </div>
    </section>
  );
}
