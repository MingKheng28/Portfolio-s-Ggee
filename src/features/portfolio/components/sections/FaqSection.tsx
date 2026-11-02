import type { PortfolioFaq } from "@/features/portfolio/model";

export function FaqSection({ faqs = [] }: { faqs?: PortfolioFaq[] }) {
  if (faqs.length === 0) return null;

  return (
    <section className="content-section portfolio-faq" id="faq" aria-labelledby="faq-title">
      <div className="section-label"><span>FAQ</span></div>
      <div className="section-content">
        <h2 id="faq-title">Một vài câu hỏi thường gặp</h2>
        <div className="portfolio-faq__list">
          {faqs.map((faq, index) => (
            <details className="portfolio-faq__item" key={`${faq.question}-${index}`}>
              <summary><span>{faq.question}</span><b aria-hidden="true">+</b></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
