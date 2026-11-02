import Link from "next/link";
import { copy } from "@/features/portfolio/content/copy";
import { getFeaturedProjects } from "@/features/projects/data/projects";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { ProjectsGallery } from "@/features/projects/components/ProjectsGallery";
import type { Project } from "@/features/projects/model";

export function ProjectsSection({ projects: allProjects = [] }: { projects?: Project[] }) {
  const projects = getFeaturedProjects(allProjects);
  const hasMoreProjects = allProjects.length > projects.length;

  return (
    <section className="content-section projects-section" id="projects" aria-labelledby="projects-title">
      <div className="projects-section__heading">
        <div className="projects-section__heading-main">
          <h2 id="projects-title">{copy.projects.title}</h2>
        </div>
        {hasMoreProjects && (
          <div className="projects-section__heading-aside">
            <Link className="text-link" href="/projects">
              {copy.projects.viewAll}<span aria-hidden="true">↗</span>
            </Link>
          </div>
        )}
      </div>
      <div className="projects-section__body">
        <ProjectsGallery />
        {projects.length > 0 ? (
          <div className="project-list projects-gallery__projects">
            {projects.map((project) => <ProjectCard key={project.slug} project={project} />)}
          </div>
        ) : null}
      </div>
    </section>
  );
}
