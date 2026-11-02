import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { copy } from "@/features/portfolio/content/copy";
import { getPublicProjectBySlug } from "@/features/projects/data/public-projects";
import { ProjectDetailView } from "@/features/projects/components/ProjectDetailView";

type ProjectPageProps = { params: Promise<{ slug: string }> };

async function projectFor(slug: string) {
  return getPublicProjectBySlug(slug, "vi");
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await projectFor(slug);
  if (!project) return { title: "Không tìm thấy dự án" };
  return {
    title: project.seoTitle || project.title,
    description: project.seoDescription || project.summary || `Thông tin về ${project.title}.`,
    openGraph: { title: `${project.title} — Portfolio`, description: project.seoDescription || project.summary || `Thông tin về ${project.title}.`, ...(project.cover?.url ? { images: [project.cover.url] } : {}) }
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await projectFor(slug);
  if (!project) notFound();
  return <><SiteHeader /><ProjectDetailView project={project} locale="vi" copy={{
    back: copy.project.back, description: "Về tác phẩm", challenge: copy.project.challenge, approach: copy.project.approach,
    outcome: copy.project.outcome, technologies: copy.project.technologies,
    projectLink: copy.project.projectLink, repositoryLink: copy.project.repositoryLink,
    gallery: "Thư viện hình ảnh", artwork: "Thông tin tác phẩm", role: "Vai trò", year: "Năm",
    medium: "Chất liệu", technique: "Kỹ thuật", support: "Bề mặt", dimensions: "Kích thước", series: "Bộ tranh"
  }} /><SiteFooter /></>;
}
