import Image from "next/image";
import Link from "next/link";
import type { Project, ProjectLocale } from "@/features/projects/model";

export type ProjectDetailCopy = {
  back: string;
  description: string;
  challenge: string;
  approach: string;
  outcome: string;
  technologies: string;
  projectLink: string;
  repositoryLink: string;
  gallery: string;
  artwork: string;
  role: string;
  year: string;
  medium: string;
  technique: string;
  support: string;
  dimensions: string;
  series: string;
};

function ProjectSection({ title, content }: { title: string; content?: string }) {
  if (!content?.trim()) return null;
  return <section><h2>{title}</h2><p>{content}</p></section>;
}

export function ProjectDetailView({ project, locale, copy }: { project: Project; locale: ProjectLocale; copy: ProjectDetailCopy }) {
  const coverUrl = project.cover?.url || project.coverImage;
  const coverAlt = project.cover?.alt || project.coverAlt || project.title;
  const gallery = (project.media ?? []).filter((item) => item.url !== coverUrl);
  const artworkRows = project.artwork ? [
    [copy.medium, project.artwork.medium],
    [copy.technique, project.artwork.technique],
    [copy.support, project.artwork.support],
    [copy.dimensions, project.artwork.widthCm && project.artwork.heightCm ? `${project.artwork.widthCm} × ${project.artwork.heightCm} cm` : null],
    [copy.series, project.artwork.seriesName],
    [copy.year, project.artwork.createdYear]
  ].filter((item): item is [string, string | number] => item[1] !== null && item[1] !== undefined && item[1] !== "") : [];
  const contentLocale = project.contentLocale ?? locale;

  return <main id="main-content" className="project-detail" lang={contentLocale}>
    <Link className="text-link" href={locale === "en" ? "/en/projects" : "/projects"}>← {copy.back}</Link>
    {locale === "en" && project.fallbackUsed && <p className="project-detail__fallback" lang="en" role="status">Vietnamese content is shown where an English translation has not been added.</p>}
    <header className="project-detail__header">
      <p className="eyebrow"><span className="eyebrow__line" aria-hidden="true" />{[
        project.itemType === "product" ? (locale === "en" ? "Artwork" : "Sản phẩm") : (locale === "en" ? "Project" : "Dự án"),
        project.group?.name || project.groupName || project.category,
        project.year
      ].filter(Boolean).join(" · ")}</p>
      <h1>{project.title}</h1>
      {project.subtitle && <p className="project-detail__subtitle">{project.subtitle}</p>}
      {project.summary && <p className="project-detail__summary">{project.summary}</p>}
      {project.role && <p className="project-detail__role">{copy.role}: {project.role}</p>}
    </header>

    {coverUrl && <div className="project-detail__cover"><Image src={coverUrl} alt={coverAlt} width={project.cover?.width || 1600} height={project.cover?.height || 1000} sizes="(max-width: 760px) 100vw, 84vw" priority /></div>}

    <div className="project-detail__body">
      <ProjectSection title={copy.description} content={project.description} />
      {project.itemType === "project" && <>
        <ProjectSection title={copy.challenge} content={project.challenge} />
        <ProjectSection title={copy.approach} content={project.approach} />
        <ProjectSection title={copy.outcome} content={project.outcome} />
      </>}
      {project.itemType === "product" && artworkRows.length > 0 && <section className="project-detail__artwork"><h2>{copy.artwork}</h2><dl>{artworkRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>}
      {project.technologies.length > 0 && <section><h2>{copy.technologies}</h2><ul className="project-detail__technologies">{project.technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul></section>}
      {(project.projectUrl || project.repositoryUrl) && <section className="project-detail__links" aria-label={locale === "en" ? "Project links" : "Liên kết dự án"}><h2>{locale === "en" ? "Links" : "Liên kết"}</h2><div>
        {project.projectUrl && <a className="button button--primary" href={project.projectUrl} target="_blank" rel="noreferrer">{copy.projectLink} <span aria-hidden="true">↗</span></a>}
        {project.repositoryUrl && <a className="button button--secondary" href={project.repositoryUrl} target="_blank" rel="noreferrer">{copy.repositoryLink} <span aria-hidden="true">↗</span></a>}
      </div></section>}
    </div>

    {gallery.length > 0 && <section className="project-detail__gallery" aria-labelledby="project-gallery-title"><div className="project-detail__gallery-heading"><p className="eyebrow">{locale === "en" ? "MORE VIEWS" : "GÓC NHÌN KHÁC"}</p><h2 id="project-gallery-title">{copy.gallery}</h2></div><div className="project-detail__gallery-grid">{gallery.map((item) => <figure key={item.url}><div><Image src={item.url} alt={item.alt} width={item.width || 1200} height={item.height || 900} sizes="(max-width: 640px) 100vw, (max-width: 950px) 50vw, 38vw" /></div>{item.caption && <figcaption>{item.caption}</figcaption>}</figure>)}</div></section>}
  </main>;
}
