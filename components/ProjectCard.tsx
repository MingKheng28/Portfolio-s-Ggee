import { site } from "@/content/site";

type Project = (typeof site.projects)[number];

export function ProjectCard({ project }: { project: Project }) {
  return <article className="project-card">
    <a href="#contact" aria-label={`Discuss a project like ${project.title}`} className={`project-art ${project.className}`}>
      <span className="project-art-inner" aria-hidden="true">{project.title}</span>
      <span className="project-arrow" aria-hidden="true">↗</span>
    </a>
    <div className="project-meta"><span>{project.number} / {project.type}</span><span>{project.year}</span></div>
    <h3>{project.title}</h3>
    <p>{project.description}</p>
  </article>;
}
