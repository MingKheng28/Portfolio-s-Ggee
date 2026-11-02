"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AccordionGallery from "@/features/projects/components/visual/AccordionGallery";
import ChromaGrid from "@/features/projects/components/visual/ChromaGrid";
import type { Project, ProjectGroup, ProjectLocale } from "@/features/projects/model";
import "./ProjectsIndex.css";

type ProjectsCopy = { eyebrow: string; title: string; description: string; openProject: string; emptyState: string };
type ProjectsIndexProps = {
  projects: Project[];
  groups: ProjectGroup[];
  copy: ProjectsCopy;
  locale: ProjectLocale;
  initialQuery?: string;
  initialType?: "project" | "product";
  initialGroup?: string;
  nextCursor?: string | null;
  total: number;
  initialError?: string;
};

type ProjectsResponse = {
  data: Project[];
  pagination: { total: number; nextCursor: string | null };
};

const formatCount = (value: number) => String(value).padStart(2, "0");

function apiUrl(locale: ProjectLocale, type: string, group: string, query: string, cursor?: string | null) {
  const params = new URLSearchParams({ locale, limit: "12" });
  if (type) params.set("type", type);
  if (group) params.set("group", group);
  if (query.trim()) params.set("q", query.trim());
  if (cursor) params.set("cursor", cursor);
  return `/api/v1/projects?${params.toString()}`;
}

function syncQuery(type: string, group: string, query: string, cursor?: string | null) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (group) params.set("group", group);
  if (query.trim()) params.set("q", query.trim());
  if (cursor) params.set("cursor", cursor);
  const target = `${window.location.pathname}${params.size ? `?${params.toString()}` : ""}`;
  window.history.replaceState(null, "", target);
}

export function ProjectsIndex({
  projects: initialProjects,
  groups: initialGroups,
  copy,
  locale,
  initialQuery = "",
  initialType,
  initialGroup = "",
  nextCursor: initialNextCursor = null,
  total: initialTotal,
  initialError = ""
}: ProjectsIndexProps) {
  const [projects, setProjects] = useState(initialProjects);
  const [groups, setGroups] = useState(initialGroups);
  const [activeType, setActiveType] = useState(initialType ?? "");
  const [activeGroup, setActiveGroup] = useState(initialGroup);
  const [query, setQuery] = useState(initialQuery);
  const [total, setTotal] = useState(initialTotal);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [loading, setLoading] = useState(Boolean(initialError));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(initialError);
  const isFirstFilterEffect = useRef(true);
  const [hasFallback, setHasFallback] = useState(initialProjects.some((project) => project.fallbackUsed));

  const fetchPage = useCallback(async (cursor: string | null, append: boolean, signal?: AbortSignal) => {
    const [projectResponse, groupResponse] = await Promise.all([
      fetch(apiUrl(locale, activeType, activeGroup, query, cursor), { cache: "no-store", signal }),
      fetch(`/api/v1/project-groups?locale=${locale}${activeType ? `&type=${activeType}` : ""}`, { cache: "no-store", signal })
    ]);
    const projectsPayload = await projectResponse.json() as ProjectsResponse & { error?: { message?: string } };
    const groupsPayload = await groupResponse.json() as { data: ProjectGroup[]; error?: { message?: string } };
    if (!projectResponse.ok) throw new Error(projectsPayload.error?.message ?? "Không tải được thư viện dự án.");
    if (!groupResponse.ok) throw new Error(groupsPayload.error?.message ?? "Không tải được nhóm dự án.");
    setProjects((current) => append ? [...current, ...projectsPayload.data] : projectsPayload.data);
    setGroups(groupsPayload.data);
    setTotal(projectsPayload.pagination.total);
    setNextCursor(projectsPayload.pagination.nextCursor);
    setHasFallback(projectsPayload.data.some((project) => project.fallbackUsed));
    setError("");
  }, [activeGroup, activeType, locale, query]);

  useEffect(() => {
    if (isFirstFilterEffect.current) {
      isFirstFilterEffect.current = false;
      if (!initialError) return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timeout = window.setTimeout(() => {
      void fetchPage(null, false, controller.signal)
        .catch((cause) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không tải được thư viện."); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, query.trim() ? 240 : 0);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [activeGroup, activeType, fetchPage, initialError, query]);

  useEffect(() => { syncQuery(activeType, activeGroup, query); }, [activeGroup, activeType, query]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true); setError("");
    try {
      await fetchPage(nextCursor, true);
      syncQuery(activeType, activeGroup, query, nextCursor);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không tải được trang tiếp."); }
    finally { setLoadingMore(false); }
  }

  const spotlight = projects.filter((project) => project.featured && (project.cover?.url || project.coverImage)).slice(0, 4);
  const spotlightSlugs = new Set(spotlight.map((project) => project.slug));
  const gallery = projects.filter((project) => (project.cover?.url || project.coverImage) && !spotlightSlugs.has(project.slug));
  const textProjects = projects.filter((project) => !project.cover?.url && !project.coverImage);
  const localeRoot = locale === "en" ? "/en" : "";
  const selectedGroupName = groups.find((group) => group.slug === activeGroup)?.name;
  const projectLabel = locale === "en" ? "Case studies" : "Dự án";
  const productLabel = locale === "en" ? "Artworks" : "Tranh / sản phẩm";
  const typeLabel = (project: Project) => project.itemType === "product" ? productLabel : projectLabel;
  const groupLabel = (project: Project) => project.group?.name ?? project.groupName ?? (locale === "en" ? "Uncategorized" : "Chưa phân loại");
  const formatMeta = (project: Project) => [typeLabel(project), groupLabel(project), project.year].filter(Boolean).join(" · ");
  const cards = useMemo(() => gallery.map((project) => ({
    image: project.cover?.url || project.coverImage || "",
    title: project.title,
    subtitle: [typeLabel(project), groupLabel(project), project.year].filter(Boolean).join(" · "),
    alt: project.cover?.alt || project.coverAlt || project.title,
    accent: "#c51e3a",
    url: `${localeRoot}/projects/${project.slug}`
  })), [gallery, localeRoot]);
  const spotlightCards = spotlight.map((project) => ({
    image: project.cover?.url || project.coverImage || "",
    label: project.title,
    alt: project.cover?.alt || project.coverAlt || project.title,
    link: `${localeRoot}/projects/${project.slug}`
  }));
  const titleParts = copy.title.trim().split(/\s+/);
  const titleSplit = Math.ceil(titleParts.length / 2);
  const titleLead = titleParts.slice(0, titleSplit).join(" ") || copy.title;
  const titleRest = titleParts.slice(titleSplit).join(" ");
  const noResults = !loading && !error && projects.length === 0;

  return (
    <main id="main-content" className="projects-page" lang={locale}>
      <section className="projects-page__hero" aria-labelledby="projects-title">
        <div className="projects-page__hero-copy">
          <p className="projects-page__kicker"><span className="eyebrow__line" aria-hidden="true" />{copy.eyebrow}<span className="projects-page__index-mark">/ WORK INDEX</span></p>
          <h1 id="projects-title"><span>{titleLead}</span>{titleRest && <em>{titleRest}</em>}</h1>
          <p className="projects-page__intro">{copy.description}</p>
          <Link className="projects-page__explore" href="#project-index">{locale === "en" ? "Explore the archive" : "Khám phá thư viện"}<span aria-hidden="true">↓</span></Link>
        </div>
        <figure className="projects-page__visual">
          <Image src="/images/portfolio-materials.jpg" alt={locale === "en" ? "Cherry red and warm paper textures from the portfolio visual identity." : "Chất liệu giấy, màu cherry và ánh sáng dịu trong bộ nhận diện portfolio."} fill priority sizes="(max-width: 760px) 100vw, 48vw" />
          <span className="projects-page__visual-wash" aria-hidden="true" />
          <figcaption><span>PORTFOLIO / SELECTED WORK</span><span aria-hidden="true">✳</span></figcaption>
        </figure>
        <div className="projects-page__metrics" aria-label={locale === "en" ? "Archive summary" : "Tổng quan thư viện"}>
          <div><span>{formatCount(total)}</span><small>{locale === "en" ? "Published items" : "Mục công khai"}</small></div>
          <div><span>{formatCount(projects.filter((project) => project.featured).length)}</span><small>{locale === "en" ? "Selected" : "Được chọn"}</small></div>
          <div><span>{formatCount(groups.length)}</span><small>{locale === "en" ? "Groups" : "Danh mục"}</small></div>
        </div>
      </section>

      <section id="project-index" className="projects-index" aria-labelledby="project-index-title">
        <div className="projects-index__heading"><div><p className="eyebrow"><span className="eyebrow__line" aria-hidden="true" />PROJECT ARCHIVE</p><h2 id="project-index-title">{locale === "en" ? "Selected works" : "Thư viện dự án"}</h2></div><p className="projects-index__description">{locale === "en" ? "Search by title or browse by content type and group." : "Tìm theo tên hoặc duyệt theo loại nội dung và nhóm tranh."}</p></div>

        {locale === "en" && hasFallback && <p className="projects-index__fallback" role="status" lang="vi">Một số nội dung chưa có bản dịch tiếng Anh, đang hiển thị nội dung tiếng Việt.</p>}
        <div className="projects-index__controls">
          <div className="projects-index__filters-wrap">
            <div className="projects-index__type-filters" role="group" aria-label={locale === "en" ? "Filter by content type" : "Lọc theo loại nội dung"}>
              {[{ value: "", label: locale === "en" ? "All" : "Tất cả" }, { value: "project", label: projectLabel }, { value: "product", label: productLabel }].map((filter) => <button key={filter.value || "all"} className="projects-index__type-filter" type="button" aria-pressed={activeType === filter.value} onClick={() => setActiveType(filter.value)}>{filter.label}</button>)}
            </div>
            <div className="projects-index__filters" role="group" aria-label={locale === "en" ? "Filter by group" : "Lọc theo nhóm"}>
              <button className="projects-index__filter" type="button" aria-pressed={!activeGroup} onClick={() => setActiveGroup("")}><span>{locale === "en" ? "All groups" : "Tất cả nhóm"}</span><small>{formatCount(total)}</small></button>
              {groups.map((group) => <button key={group.slug} className="projects-index__filter" type="button" aria-pressed={activeGroup === group.slug} onClick={() => setActiveGroup(group.slug)}><span>{group.name}</span><small>{formatCount(group.publishedCount)}</small></button>)}
            </div>
          </div>
          <label className="projects-index__search"><span>{locale === "en" ? "Search" : "Tìm trong thư viện"}<span className="visually-hidden">{locale === "en" ? " by title or group" : " theo tên hoặc nhóm"}</span></span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "en" ? "Title, group, artwork…" : "Tên, nhóm, tác phẩm…"} /><span className="projects-index__search-icon" aria-hidden="true">⌕</span></label>
        </div>

        <p className="projects-index__result-count" aria-live="polite" aria-atomic="true">{loading ? (locale === "en" ? "Loading archive…" : "Đang tải thư viện…") : <>{locale === "en" ? "Showing" : "Hiển thị"} <strong>{formatCount(projects.length)}</strong> / {formatCount(total)} {locale === "en" ? "items" : "mục"}{selectedGroupName ? ` · ${selectedGroupName}` : ""}</>}</p>
        {error && <div className="projects-index__feedback is-error" role="alert"><span>{error}</span><button className="projects-index__retry" onClick={() => { setError(""); setLoading(true); void fetchPage(null, false).catch((cause) => setError(cause instanceof Error ? cause.message : "Không thể kết nối API." )).finally(() => setLoading(false)); }} type="button">{locale === "en" ? "Try again" : "Thử lại"}</button></div>}
        {noResults && <div className="projects-index__empty" role="status"><span className="projects-index__empty-number">00</span><div><p className="eyebrow">{locale === "en" ? "NOTHING HERE YET" : "ĐANG CẬP NHẬT"}</p><h3>{copy.emptyState}</h3><p>{locale === "en" ? "Published works will appear here." : "Nội dung sẽ xuất hiện tại đây khi được công khai."}</p></div><span className="projects-index__empty-mark" aria-hidden="true">✳</span></div>}
        {!loading && projects.length > 0 && <>
          <div id="project-results" className="projects-index__results">
            {spotlight.length > 0 && <section className="projects-index__featured" aria-label={locale === "en" ? "Selected works" : "Nội dung nổi bật"}><div className="projects-index__subheading"><p className="eyebrow">{locale === "en" ? "HIGHLIGHTS" : "NỘI DUNG NỔI BẬT"}</p><span>{formatCount(spotlight.length)} ITEMS</span></div><AccordionGallery items={spotlightCards} ariaLabel={locale === "en" ? "Featured work, select an item to open details" : "Nội dung nổi bật, chọn để mở chi tiết"} defaultIndex={0} accentColor="#f17b8e" overlayColor="#580f25" textColor="#fffdfb" height={390} gap={12} radius={10} expandRatio={0.5} grayscale showLabels trigger="click" className="projects-featured-gallery" /></section>}
            {cards.length > 0 && <section className="projects-index__gallery" aria-label={locale === "en" ? "Published works with images" : "Nội dung có ảnh bìa"}><div className="projects-index__subheading"><p className="eyebrow">{locale === "en" ? "THE ARCHIVE" : "TOÀN BỘ NỘI DUNG"}</p><span>{formatCount(cards.length)} ITEMS</span></div><ChromaGrid items={cards} columns={Math.min(3, cards.length)} minCardWidth={270} gap={24} radius={220} reveal="card" aspectRatio="4 / 3" cardRadius={14} showInfo theme="light" grayscale={0.08} dim={0} glow={0.48} borderGlow={0.7} className="projects-chroma-grid" /></section>}
            {textProjects.length > 0 && <section className="projects-index__text-list" aria-label={locale === "en" ? "Case studies without cover images" : "Nội dung chưa có ảnh bìa"}><div className="projects-index__subheading"><p className="eyebrow">CASE STUDIES</p><span>{formatCount(textProjects.length)} ITEMS</span></div><div className="projects-index__text-grid">{textProjects.map((project) => <article className="projects-index__text-card" key={project.slug} lang={project.contentLocale ?? locale}><Link href={`${localeRoot}/projects/${project.slug}`} aria-label={`${copy.openProject}: ${project.title}`}><span className="projects-index__text-meta">{formatMeta(project)}</span><span className="projects-index__text-title">{project.title}</span><span className="projects-index__text-summary">{project.summary}</span><span className="projects-index__text-open">{copy.openProject} <span aria-hidden="true">↗</span></span></Link></article>)}</div></section>}
          </div>
          {nextCursor && <div className="projects-index__load-more"><button disabled={loadingMore} onClick={() => void loadMore()} type="button">{loadingMore ? (locale === "en" ? "Loading…" : "Đang tải…") : (locale === "en" ? "Load more works" : "Tải thêm tác phẩm")} <span aria-hidden="true">↓</span></button></div>}
        </>}
      </section>
    </main>
  );
}
