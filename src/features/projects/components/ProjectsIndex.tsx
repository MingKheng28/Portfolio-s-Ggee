"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import AccordionGallery from "@/features/projects/components/visual/AccordionGallery";
import ChromaGrid from "@/features/projects/components/visual/ChromaGrid";
import type { Project } from "@/features/projects/model";
import "./ProjectsIndex.css";

type ProjectsCopy = {
  eyebrow: string;
  title: string;
  description: string;
  openProject: string;
  emptyState: string;
};

type ProjectsIndexProps = {
  projects: Project[];
  copy: ProjectsCopy;
};

const UNCATEGORIZED = "Chưa phân loại";
const SPOTLIGHT_LIMIT = 4;

const projectCategory = (project: Project) => project.groupName?.trim() || project.category?.trim() || UNCATEGORIZED;
const projectType = (project: Project) => project.itemType === "product" ? "product" : "project";
const projectTypeLabel = (project: Project) => projectType(project) === "product" ? "Sản phẩm" : "Dự án";

const formatCount = (value: number) => String(value).padStart(2, "0");

export function ProjectsIndex({ projects, copy }: ProjectsIndexProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<"all" | "project" | "product">("all");
  const [query, setQuery] = useState("");

  const categories = useMemo(
    () => Array.from(new Set(projects.map(projectCategory))),
    [projects]
  );
  const projectCount = projects.filter((project) => projectType(project) === "project").length;
  const productCount = projects.length - projectCount;
  const hasProducts = productCount > 0;

  const filteredProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("vi");

    return projects.filter((project) => {
      const matchesCategory = activeCategory === null || projectCategory(project) === activeCategory;
      const matchesType = activeType === "all" || projectType(project) === activeType;
      if (!matchesCategory || !matchesType) return false;
      if (!normalizedQuery) return true;

      const searchable = [
        project.title,
        project.summary,
        project.category,
        project.groupName,
        project.year?.toString(),
        projectTypeLabel(project),
        project.role,
        ...project.technologies
      ].filter(Boolean).join(" ").toLocaleLowerCase("vi");

      return searchable.includes(normalizedQuery);
    });
  }, [activeCategory, activeType, projects, query]);

  const spotlightProjects = filteredProjects
    .filter((project) => project.featured && project.coverImage)
    .slice(0, SPOTLIGHT_LIMIT);
  const spotlightSlugs = new Set(spotlightProjects.map((project) => project.slug));
  const galleryProjects = filteredProjects.filter(
    (project) => project.coverImage && !spotlightSlugs.has(project.slug)
  );
  const textProjects = filteredProjects.filter((project) => !project.coverImage);
  const titleParts = copy.title.trim().split(/\s+/);
  const titleSplit = Math.ceil(titleParts.length / 2);
  const titleLead = titleParts.slice(0, titleSplit).join(" ") || copy.title;
  const titleRest = titleParts.slice(titleSplit).join(" ");
  const totalFeatured = projects.filter((project) => project.featured).length;

  const galleryItems = spotlightProjects.map((project) => ({
    image: project.coverImage || "",
    label: project.title,
    alt: project.coverAlt || `Ảnh bìa dự án ${project.title}`,
    link: `/projects/${project.slug}`
  }));

  const chromaItems = galleryProjects.map((project) => ({
    image: project.coverImage || "",
    title: project.title,
    subtitle: [projectTypeLabel(project), projectCategory(project), project.year].filter(Boolean).join(" · "),
    alt: project.coverAlt || `Ảnh bìa dự án ${project.title}`,
    accent: "#c51e3a",
    url: `/projects/${project.slug}`
  }));

  const noResults = projects.length > 0 && filteredProjects.length === 0;

  return (
    <main id="main-content" className="projects-page">
      <section className="projects-page__hero" aria-labelledby="projects-title">
        <div className="projects-page__hero-copy">
          <p className="projects-page__kicker">
            <span className="eyebrow__line" aria-hidden="true" />
            {copy.eyebrow}
            <span className="projects-page__index-mark">/ WORK INDEX</span>
          </p>
          <h1 id="projects-title">
            <span>{titleLead}</span>
            {titleRest && <em>{titleRest}</em>}
          </h1>
          <p className="projects-page__intro">{copy.description}</p>
          <Link className="projects-page__explore" href="#project-index">
            Khám phá thư viện <span aria-hidden="true">↓</span>
          </Link>
        </div>

        <figure className="projects-page__visual">
          <Image
            src="/images/portfolio-materials.jpg"
            alt="Chất liệu giấy, màu cherry và ánh sáng dịu trong bộ nhận diện portfolio."
            fill
            priority
            sizes="(max-width: 760px) 100vw, 48vw"
          />
          <span className="projects-page__visual-wash" aria-hidden="true" />
          <figcaption>
            <span>PORTFOLIO / SELECTED WORK</span>
            <span aria-hidden="true">✳</span>
          </figcaption>
        </figure>

        <div className="projects-page__metrics" aria-label="Tổng quan thư viện">
          <div>
            <span>{formatCount(projects.length)}</span>
            <small>Mục công khai</small>
          </div>
          <div>
            <span>{formatCount(totalFeatured)}</span>
            <small>Được chọn</small>
          </div>
          <div>
            <span>{formatCount(categories.length)}</span>
            <small>Danh mục</small>
          </div>
        </div>
      </section>

      <section id="project-index" className="projects-index" aria-labelledby="project-index-title">
        <div className="projects-index__heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" />
              PROJECT ARCHIVE
            </p>
            <h2 id="project-index-title">Thư viện dự án</h2>
          </div>
          <p className="projects-index__description">
            Tìm theo tên, nhóm hoặc công nghệ để đi thẳng đến phần phù hợp.
          </p>
        </div>

        {projects.length > 0 ? (
          <>
            <div className="projects-index__controls">
              <div className="projects-index__filters-wrap">
                {hasProducts && (
                  <div className="projects-index__type-filters" role="group" aria-label="Lọc theo loại nội dung">
                    <button
                      className="projects-index__type-filter"
                      type="button"
                      aria-pressed={activeType === "all"}
                      onClick={() => setActiveType("all")}
                    >
                      Tất cả <small>{formatCount(projects.length)}</small>
                    </button>
                    <button
                      className="projects-index__type-filter"
                      type="button"
                      aria-pressed={activeType === "project"}
                      onClick={() => setActiveType("project")}
                    >
                      Dự án <small>{formatCount(projectCount)}</small>
                    </button>
                    <button
                      className="projects-index__type-filter"
                      type="button"
                      aria-pressed={activeType === "product"}
                      onClick={() => setActiveType("product")}
                    >
                      Sản phẩm <small>{formatCount(productCount)}</small>
                    </button>
                  </div>
                )}
                <div className="projects-index__filters" role="group" aria-label="Lọc theo nhóm">
                  {[null, ...categories].map((category) => {
                    const count = category === null
                      ? projects.filter((project) => activeType === "all" || projectType(project) === activeType).length
                      : projects.filter((project) => projectCategory(project) === category && (activeType === "all" || projectType(project) === activeType)).length;

                    return (
                      <button
                        key={category ?? "all-categories"}
                        className="projects-index__filter"
                        type="button"
                        aria-pressed={activeCategory === category}
                        onClick={() => setActiveCategory(category)}
                      >
                        <span>{category ?? "Tất cả"}</span>
                        <small>{formatCount(count)}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="projects-index__search">
                <span>Tìm trong thư viện</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tên, nhóm, vai trò, công nghệ…"
                />
                <span className="projects-index__search-icon" aria-hidden="true">⌕</span>
              </label>
            </div>

            <p className="projects-index__result-count" aria-live="polite" aria-atomic="true">
              Hiển thị <strong>{formatCount(filteredProjects.length)}</strong> / {formatCount(projects.length)} mục
            </p>

            {noResults ? (
              <div className="projects-index__no-results" role="status">
                <span>Không có kết quả phù hợp.</span>
                <button type="button" onClick={() => { setQuery(""); setActiveCategory(null); setActiveType("all"); }}>
                  Xóa bộ lọc <span aria-hidden="true">↗</span>
                </button>
              </div>
            ) : (
              <div id="project-results" className="projects-index__results">
                {spotlightProjects.length > 0 && (
                  <section className="projects-index__featured" aria-label="Nội dung nổi bật">
                    <div className="projects-index__subheading">
                      <p className="eyebrow">NỘI DUNG NỔI BẬT</p>
                      <span>{formatCount(spotlightProjects.length)} ITEMS</span>
                    </div>
                    <AccordionGallery
                      items={galleryItems}
                      ariaLabel="Nội dung nổi bật, chọn để mở chi tiết"
                      defaultIndex={0}
                      accentColor="#f17b8e"
                      overlayColor="#580f25"
                      textColor="#fffdfb"
                      height={390}
                      gap={12}
                      radius={10}
                      expandRatio={0.5}
                      grayscale
                      showLabels
                      trigger="click"
                      className="projects-featured-gallery"
                    />
                  </section>
                )}

                {galleryProjects.length > 0 && (
                  <section className="projects-index__gallery" aria-label="Nội dung có ảnh bìa">
                    <div className="projects-index__subheading">
                      <p className="eyebrow">TOÀN BỘ NỘI DUNG</p>
                      <span>{formatCount(galleryProjects.length)} ITEMS</span>
                    </div>
                    <ChromaGrid
                      items={chromaItems}
                      columns={Math.min(3, galleryProjects.length)}
                      minCardWidth={270}
                      gap={24}
                      radius={220}
                      reveal="card"
                      aspectRatio="4 / 3"
                      cardRadius={14}
                      showInfo
                      theme="light"
                      grayscale={0.08}
                      dim={0}
                      glow={0.48}
                      borderGlow={0.7}
                      className="projects-chroma-grid"
                    />
                  </section>
                )}

                {textProjects.length > 0 && (
                  <section className="projects-index__text-list" aria-label="Nội dung chưa có ảnh bìa">
                    <div className="projects-index__subheading">
                      <p className="eyebrow">CASE STUDIES</p>
                      <span>{formatCount(textProjects.length)} ITEMS</span>
                    </div>
                    <div className="projects-index__text-grid">
                      {textProjects.map((project) => (
                        <article className="projects-index__text-card" key={project.slug}>
                          <Link href={`/projects/${project.slug}`} aria-label={`${copy.openProject}: ${project.title}`}>
                            <span className="projects-index__text-meta">
                              {projectTypeLabel(project)} · {projectCategory(project)}{project.year ? ` · ${project.year}` : ""}
                            </span>
                            <span className="projects-index__text-title">{project.title}</span>
                            <span className="projects-index__text-summary">{project.summary}</span>
                            <span className="projects-index__text-open">{copy.openProject} <span aria-hidden="true">↗</span></span>
                          </Link>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="projects-index__empty" role="status">
            <span className="projects-index__empty-number">00</span>
            <div>
              <p className="eyebrow">ĐANG CẬP NHẬT</p>
              <h3>{copy.emptyState}</h3>
              <p>Nội dung sẽ xuất hiện tại đây khi được công khai.</p>
            </div>
            <span className="projects-index__empty-mark" aria-hidden="true">✳</span>
          </div>
        )}
      </section>
    </main>
  );
}
