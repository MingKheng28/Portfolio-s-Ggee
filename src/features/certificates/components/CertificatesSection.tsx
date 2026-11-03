import type { PublicCertificate } from "@/features/certificates/model";
import { copy } from "@/features/portfolio/content/copy";

export function CertificatesSection({ certificates }: { certificates: PublicCertificate[] }) {
  if (!certificates.length) return null;

  return (
    <section className="content-section certificates-section" id="certificates" aria-labelledby="certificates-title">
      <div className="section-label">
        <span>{copy.certificates.eyebrow}</span>
      </div>
      <div className="section-content">
        <h2 id="certificates-title">{copy.certificates.title}</h2>
        <p className="certificates-section__intro">{copy.certificates.intro}</p>
        <ul className="certificates-gallery">
          {certificates.map((certificate) => (
            <li className="certificates-gallery__item" key={certificate.id}>
              <img
                src={certificate.imageUrl}
                alt={certificate.altText}
                width={certificate.width ?? undefined}
                height={certificate.height ?? undefined}
                sizes="(max-width: 768px) 92vw, (max-width: 1200px) 46vw, 30vw"
                loading="lazy"
                decoding="async"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
