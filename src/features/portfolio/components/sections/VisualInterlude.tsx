import Image from "next/image";
import { copy } from "@/features/portfolio/content/copy";

export function VisualInterlude() {
  return (
    <section className="visual-interlude" aria-labelledby="visual-interlude-title">
      <div className="visual-interlude__inner">
        <header className="visual-interlude__intro">
          <p className="eyebrow">
            <span className="eyebrow__line" aria-hidden="true" />
            {copy.visuals.eyebrow}
          </p>
          <h2 id="visual-interlude-title">{copy.visuals.title}</h2>
          <p>{copy.visuals.description}</p>
        </header>
        <figure className="visual-interlude__figure visual-interlude__figure--portrait">
          <Image
            src="/images/portfolio-materials.jpg"
            alt="Dải nhung burgundy và lụa hồng phấn bên hình khối acrylic đỏ trên nền giấy ngà."
            width={1122}
            height={1402}
            sizes="(max-width: 760px) 100vw, (max-width: 1100px) 42vw, 480px"
          />
          <figcaption>{copy.visuals.materialsCaption}</figcaption>
        </figure>
        <figure className="visual-interlude__figure visual-interlude__figure--closing">
          <Image
            src="/images/portfolio-closing.jpg"
            alt="Nhung burgundy trải trên nền blush với một đường cong acrylic đỏ trong suốt."
            width={1672}
            height={941}
            sizes="(max-width: 760px) 100vw, 72vw"
          />
          <figcaption>{copy.visuals.closingCaption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
