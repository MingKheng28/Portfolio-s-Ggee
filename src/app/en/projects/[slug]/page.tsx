import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getPublicProjectBySlug } from "@/features/projects/data/public-projects";
import { ProjectDetailView } from "@/features/projects/components/ProjectDetailView";

type Props = { params: Promise<{ slug: string }> };
async function loadProject(slug: string) { return getPublicProjectBySlug(slug, "en"); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await loadProject(slug);
  if (!project) return { title: "Work not found", other: { "content-language": "en" } };
  return {
    title: project.seoTitle || project.title,
    description: project.seoDescription || project.summary,
    alternates: { canonical: `/en/projects/${slug}`, languages: { vi: `/projects/${slug}`, en: `/en/projects/${slug}` } },
    other: { "content-language": project.contentLocale ?? "en" },
    openGraph: { title: `${project.title} — Portfolio`, description: project.seoDescription || project.summary, ...(project.cover?.url ? { images: [project.cover.url] } : {}) }
  };
}

export default async function EnglishProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await loadProject(slug);
  if (!project) notFound();
  return <><SiteHeader /><ProjectDetailView project={project} locale="en" copy={{
    back: "Back to selected work", description: "About this work", challenge: "Challenge", approach: "Approach", outcome: "Outcome",
    technologies: "Tools and skills", projectLink: "Open project", repositoryLink: "View repository",
    gallery: "Image gallery", artwork: "Artwork details", role: "Role", year: "Year",
    medium: "Medium", technique: "Technique", support: "Support", dimensions: "Dimensions", series: "Series"
  }} /><SiteFooter /></>;
}
