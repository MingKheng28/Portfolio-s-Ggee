import { site } from "@/features/portfolio/content/site";
import { getPortfolioContent } from "@/features/portfolio/data/portfolio";
import type { Project } from "@/features/projects/model";

export async function getProjects(): Promise<Project[]> {
  return (await getPortfolioContent()).projects;
}

export function getFeaturedProjects(projects: Project[] = site.projects): Project[] {
  const featured = projects.filter((project) => project.featured);
  return featured.length > 0 ? featured : projects.slice(0, 3);
}

export async function getProjectBySlug(slug: string): Promise<Project | undefined> {
  return (await getProjects()).find((project) => project.slug === slug);
}
