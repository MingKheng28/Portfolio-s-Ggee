import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { copy } from "@/features/portfolio/content/copy";
import { getPublicProjectGroups, getPublicProjectList, InvalidProjectCursorError } from "@/features/projects/data/public-projects";
import { ProjectsIndex } from "@/features/projects/components/ProjectsIndex";

export const metadata: Metadata = {
  title: "Dự án",
  description: "Các sản phẩm và case study được công khai trong portfolio.",
  openGraph: {
    title: "Dự án — Portfolio",
    description: "Các sản phẩm và case study được công khai trong portfolio."
  }
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ProjectsPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 120) : "";
  const type = params.type === "project" || params.type === "product" ? params.type : undefined;
  const group = typeof params.group === "string" ? params.group : undefined;
  const cursor = typeof params.cursor === "string" ? params.cursor : null;
  let projects: Awaited<ReturnType<typeof getPublicProjectList>>["data"] = [];
  let groups: Awaited<ReturnType<typeof getPublicProjectGroups>> = [];
  let total = 0;
  let nextCursor: string | null = null;
  let error = "";
  try {
    const [result, categoryResult] = await Promise.all([
      getPublicProjectList({ locale: "vi", itemType: type, group, query, limit: 12, cursor }),
      getPublicProjectGroups("vi", type)
    ]);
    projects = result.data;
    total = result.pagination.total;
    nextCursor = result.pagination.nextCursor;
    groups = categoryResult;
  } catch (cause) {
    error = cause instanceof InvalidProjectCursorError
      ? "Đường dẫn phân trang đã hết hạn. Hãy thử tải lại thư viện."
      : "Chưa thể kết nối thư viện dự án. Hãy thử lại sau ít phút.";
  }

  return (
    <>
      <SiteHeader />
      <ProjectsIndex projects={projects} groups={groups} copy={copy.projects} locale="vi" initialQuery={query} initialType={type} initialGroup={group} nextCursor={nextCursor} total={total} initialError={error} />
      <SiteFooter />
    </>
  );
}
