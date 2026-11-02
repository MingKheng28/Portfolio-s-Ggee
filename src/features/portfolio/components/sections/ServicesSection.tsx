import type { PortfolioPresentation, Service } from "@/features/portfolio/model";

export function ServicesSection({ services = [], presentation }: { services?: Service[]; presentation?: PortfolioPresentation }) {
  if (services.length === 0) return null;

  return (
    <section className="content-section portfolio-services" id="services" aria-labelledby="services-title">
      <div className="section-label"><span>Dịch vụ</span></div>
      <div className="section-content">
        <h2 id="services-title">Tôi có thể hỗ trợ ở đâu</h2>
        {presentation?.servicesIntro && <p className="portfolio-services__intro">{presentation.servicesIntro}</p>}
        <div className="portfolio-services__list">
          {services.map((service, index) => (
            <article className="portfolio-services__item" key={`${service.title}-${index}`}>
              <span className="portfolio-services__number">{String(index + 1).padStart(2, "0")}</span>
              <div><h3>{service.title}</h3><p>{service.description}</p></div>
              <span aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
