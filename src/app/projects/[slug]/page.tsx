import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { copy } from "@/features/portfolio/content/copy";
import { getProjectBySlug } from "@/features/projects/data/projects";
import type { Project } from "@/features/projects/model";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) return { title: "Không tìm thấy dự án" };

  return {
    title: project.title,
    description: project.summary || `Case study: ${project.title}.`,
    openGraph: {
      title: `${project.title} — Portfolio`,
      description: project.summary || `Case study: ${project.title}.`,
      ...(project.coverImage ? { images: [project.coverImage] } : {})
    }
  };
}

function ProjectSection({ title, content }: { title: string; content?: string }) {
  if (!content?.trim()) return null;

  return (
    <section>
      <h2>{title}</h2>
      <p>{content}</p>
    </section>
  );
}

function ProjectDetail({ project }: { project: Project }) {
  return (
    <main id="main-content" className="project-detail">
      <Link className="text-link" href="/projects">← {copy.project.back}</Link>

      <header className="project-detail__header">
        <p className="eyebrow">
          <span className="eyebrow__line" aria-hidden="true" />
          {[
            project.itemType === "product" ? "Sản phẩm" : "Dự án",
            project.groupName || project.category,
            project.year
          ].filter(Boolean).join(" · ")}
        </p>
        <h1>{project.title}</h1>
        {project.summary && <p className="project-detail__summary">{project.summary}</p>}
        {project.role && <p className="project-detail__role">Vai trò: {project.role}</p>}
      </header>

      {project.coverImage && (
        <div className="project-detail__cover">
          <Image
            src={project.coverImage}
            alt={project.coverAlt || `Ảnh bìa dự án ${project.title}`}
            width={1600}
            height={1000}
            sizes="(max-width: 760px) 100vw, 84vw"
            priority
          />
        </div>
      )}

      <div className="project-detail__body">
        <ProjectSection title={copy.project.challenge} content={project.challenge} />
        <ProjectSection title={copy.project.approach} content={project.approach} />
        <ProjectSection title={copy.project.outcome} content={project.outcome} />

        {project.technologies.length > 0 && (
          <section>
            <h2>{copy.project.technologies}</h2>
            <ul className="project-detail__technologies">
              {project.technologies.map((technology) => <li key={technology}>{technology}</li>)}
            </ul>
          </section>
        )}

        {(project.projectUrl || project.repositoryUrl) && (
          <section className="project-detail__links" aria-label="Liên kết dự án">
            <h2>Liên kết</h2>
            <div>
              {project.projectUrl && (
                <a className="button button--primary" href={project.projectUrl} target="_blank" rel="noreferrer">
                  {copy.project.projectLink} <span aria-hidden="true">↗</span>
                </a>
              )}
              {project.repositoryUrl && (
                <a className="button button--secondary" href={project.repositoryUrl} target="_blank" rel="noreferrer">
                  {copy.project.repositoryLink} <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) notFound();

  return (
    <>
      <SiteHeader />
      <ProjectDetail project={project} />
      <SiteFooter />
    </>
  );
}
