import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getPublicProjectGroups, getPublicProjectList } from "@/features/projects/data/public-projects";
import { ProjectsIndex } from "@/features/projects/components/ProjectsIndex";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const pageCopy = {
  eyebrow: "Selected work",
  title: "Ideas, made tangible",
  description: "A considered archive of published artworks, products, and project case studies.",
  openProject: "View project",
  emptyState: "There are no published works yet."
};

function filters(params: Record<string, string | string[] | undefined>): { query: string; type: "project" | "product" | undefined; group: string | undefined; cursor: string | null } {
  return {
    query: typeof params.q === "string" ? params.q.slice(0, 120) : "",
    type: params.type === "project" || params.type === "product" ? params.type : undefined,
    group: typeof params.group === "string" ? params.group : undefined,
    cursor: typeof params.cursor === "string" ? params.cursor : null
  };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const filter = filters(params);
  try {
    const result = await getPublicProjectList({ locale: "en", itemType: filter.type, group: filter.group, query: filter.query, limit: 12, cursor: filter.cursor });
    const locales = new Set(result.data.map((project) => project.contentLocale ?? "en"));
    const contentLanguage = locales.size > 1 ? "en, vi" : [...locales][0] ?? "en";
    return {
      title: "Selected work",
      description: "Explore published artworks, products, and case studies from the portfolio.",
      alternates: { canonical: "/en/projects", languages: { vi: "/projects", en: "/en/projects" } },
      other: { "content-language": contentLanguage }
    };
  } catch {
    return { title: "Selected work", description: "Explore published artworks, products, and case studies from the portfolio.", other: { "content-language": "en" } };
  }
}

export default async function EnglishProjectsPage({ searchParams }: Props) {
  const params = await searchParams;
  const filter = filters(params);
  let projects: Awaited<ReturnType<typeof getPublicProjectList>>["data"] = [];
  let groups: Awaited<ReturnType<typeof getPublicProjectGroups>> = [];
  let total = 0;
  let nextCursor: string | null = null;
  let error = "";
  try {
    const [result, groupResult] = await Promise.all([
      getPublicProjectList({ locale: "en", itemType: filter.type, group: filter.group, query: filter.query, limit: 12, cursor: filter.cursor }),
      getPublicProjectGroups("en", filter.type)
    ]);
    projects = result.data;
    groups = groupResult;
    total = result.pagination.total;
    nextCursor = result.pagination.nextCursor;
  } catch {
    error = "The work archive is temporarily unavailable. Please try again in a moment.";
  }
  return <><SiteHeader /><ProjectsIndex projects={projects} groups={groups} copy={pageCopy} locale="en" initialQuery={filter.query} initialType={filter.type} initialGroup={filter.group} nextCursor={nextCursor} total={total} initialError={error} /><SiteFooter /></>;
}
