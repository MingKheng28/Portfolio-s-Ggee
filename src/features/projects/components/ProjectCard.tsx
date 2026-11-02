import Image from "next/image";
import Link from "next/link";
import { copy } from "@/features/portfolio/content/copy";
import type { Project } from "@/features/projects/model";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      <Link className="project-card__link" href={"/projects/" + project.slug}>
        {project.coverImage && (
          <div className="project-card__media">
            <Image
              src={project.coverImage}
              alt={project.coverAlt || project.title}
              width={1200}
              height={800}
              sizes="(max-width: 760px) 100vw, 50vw"
            />
          </div>
        )}
        <div className="project-card__meta">
          <span>{project.itemType === "product" ? "Sản phẩm" : "Dự án"}</span>
          <span>{project.groupName || project.category || "Chưa phân loại"}</span>
          <span>{project.year}</span>
        </div>
        <div className="project-card__heading">
          <h3>{project.title}</h3>
          <span className="project-card__arrow" aria-hidden="true">↗</span>
        </div>
        <p>{project.summary}</p>
        <span className="project-card__read">{copy.projects.openProject}</span>
      </Link>
    </article>
  );
}
