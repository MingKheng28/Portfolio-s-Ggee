import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { copy } from "@/features/portfolio/content/copy";
import { getProjects } from "@/features/projects/data/projects";
import { ProjectsIndex } from "@/features/projects/components/ProjectsIndex";

export const metadata: Metadata = {
  title: "Dự án",
  description: "Các sản phẩm và case study được công khai trong portfolio.",
  openGraph: {
    title: "Dự án — Portfolio",
    description: "Các sản phẩm và case study được công khai trong portfolio."
  }
};

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <>
      <SiteHeader />
      <ProjectsIndex projects={projects} copy={copy.projects} />
      <SiteFooter />
    </>
  );
}
