import type { ProcessStep } from "@/features/portfolio/model";

export function ProcessSection({ steps = [] }: { steps?: ProcessStep[] }) {
  if (steps.length === 0) return null;

  return (
    <section className="content-section portfolio-process" id="process" aria-labelledby="process-title">
      <div className="section-label"><span>Quy trình</span></div>
      <div className="section-content">
        <h2 id="process-title">Từ câu hỏi đến sản phẩm</h2>
        <ol className="portfolio-process__list">
          {steps.map((step, index) => (
            <li className="portfolio-process__item" key={`${step.title}-${index}`}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><h3>{step.title}</h3><p>{step.detail}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
