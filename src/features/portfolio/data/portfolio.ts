import "server-only";

import { cache } from "react";
import { site } from "@/features/portfolio/content/site";
import type { PublicCertificate } from "@/features/certificates/model";
import { getPublicCertificates } from "@/features/certificates/data/public-certificates";
import type { Experience, PortfolioContent, PortfolioFaq, ProcessStep, Service, SocialLink } from "@/features/portfolio/model";
import type { Project } from "@/features/projects/model";
import { getDatabaseStatus, postgresQuery } from "@/lib/postgres";

type Row = Record<string, unknown>;

async function readRows(sql: string, values: unknown[] = []): Promise<Row[] | null> {
  try {
    const result = await postgresQuery<Row>(sql, values);
    return result.rows;
  } catch {
    return null;
  }
}

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function datePeriod(start: unknown, end: unknown) {
  if (typeof start !== "string" || !start) return "";
  const format = (value: string) => {
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat("vi-VN", { month: "2-digit", year: "numeric" }).format(date);
  };
  return `${format(start)} — ${typeof end === "string" && end ? format(end) : "nay"}`;
}

function publicImageUrl(value: unknown) {
  if (typeof value !== "string") return undefined;
  if (value.startsWith("/")) return value;
  if (/^https?:\/\//i.test(value)) return value;
  return undefined;
}

async function readProjects() {
  const rows = await readRows(`
    SELECT p.id, p.slug, p.title, p.subtitle, p.summary, p.challenge, p.approach, p.outcome,
      p.role, p.year, p.project_url, p.repository_url, p.cover_asset_id, p.status, p.featured,
      p.sort_order, p.group_id, p.item_type,
      COALESCE(t.title, p.title) AS localized_title,
      COALESCE(t.subtitle, p.subtitle) AS localized_subtitle,
      COALESCE(t.summary, p.summary) AS localized_summary,
      g.name AS group_name, ma.storage_key, ma.alt_text AS cover_alt,
      COALESCE(array_agg(s.name ORDER BY s.sort_order, s.name) FILTER (WHERE s.id IS NOT NULL), '{}') AS technologies
    FROM projects p
    LEFT JOIN project_translations t ON t.project_id = p.id AND t.locale = 'vi'
    LEFT JOIN project_groups g ON g.id = p.group_id AND g.is_public
    LEFT JOIN media_assets ma ON ma.id = p.cover_asset_id
    LEFT JOIN project_skills ps ON ps.project_id = p.id
    LEFT JOIN skills s ON s.id = ps.skill_id AND s.is_public
    WHERE p.status = 'published' AND p.published_at IS NOT NULL
    GROUP BY p.id, t.title, t.subtitle, t.summary, g.name, ma.storage_key, ma.alt_text
    ORDER BY p.featured DESC, p.sort_order ASC, p.published_at DESC
  `);
  if (rows === null) return site.projects;
  if (rows.length === 0) return [];

  return rows.map((row) => {
    return {
      slug: text(row.slug),
      title: text(row.localized_title, text(row.title)),
      groupName: text(row.group_name) || undefined,
      category: text(row.group_name) || undefined,
      itemType: row.item_type === "product" ? "product" : "project",
      year: typeof row.year === "number" ? row.year : undefined,
      summary: text(row.localized_summary, text(row.summary)),
      role: text(row.role) || undefined,
      challenge: text(row.challenge) || undefined,
      approach: text(row.approach) || undefined,
      outcome: text(row.outcome) || undefined,
      technologies: Array.isArray(row.technologies) ? row.technologies.filter((item): item is string => typeof item === "string") : [],
      coverImage: publicImageUrl(row.storage_key),
      coverAlt: text(row.cover_alt) || undefined,
      projectUrl: text(row.project_url) || undefined,
      repositoryUrl: text(row.repository_url) || undefined,
      featured: row.featured === true
    } satisfies Project;
  });
}

async function readCertificates(): Promise<PublicCertificate[]> {
  try {
    return await getPublicCertificates();
  } catch {
    return [];
  }
}

export const getPortfolioContent = cache(async (): Promise<PortfolioContent> => {
  const connection = getDatabaseStatus();
  if (!connection.configured) return site;

  const [profiles, settings, projects, certificates, skills, services, process, experiences, socialLinks, faqs, lanyardRows] = await Promise.all([
    readRows("SELECT full_name, display_name, headline, intro, biography, email, location, availability, seo_title, seo_description FROM portfolio_profile WHERE id = 1"),
    readRows("SELECT hero_eyebrow, hero_title, hero_emphasis, work_intro, services_intro, contact_intro FROM site_settings WHERE id = 1"),
    readProjects(),
    readCertificates(),
    readRows("SELECT name FROM skills WHERE is_public ORDER BY sort_order, name"),
    readRows("SELECT title, description FROM services WHERE is_public ORDER BY sort_order, title"),
    readRows("SELECT title, detail FROM process_steps WHERE is_public ORDER BY sort_order, title"),
    readRows("SELECT organization, role, description, started_on::text, ended_on::text FROM experiences WHERE is_public ORDER BY sort_order, started_on DESC"),
    readRows("SELECT label, url FROM social_links WHERE is_public ORDER BY sort_order, label"),
    readRows("SELECT question, answer FROM faqs WHERE is_public ORDER BY sort_order, id"),
    readRows(`SELECT institution_name, card_label, holder_name, faculty_name, program_name, student_code,
      academic_year, portrait_asset_id, logo_asset_id, updated_at::text AS updated_at FROM portfolio_lanyard WHERE id = 1`)
  ]);

  const profile = profiles?.[0];
  const presentation = settings?.[0];
  const lanyard = lanyardRows?.[0];
  const mappedExperiences: Experience[] | null = experiences?.map((row) => ({
    organization: text(row.organization),
    role: text(row.role),
    period: datePeriod(row.started_on, row.ended_on),
    description: text(row.description) || undefined
  })) ?? null;
  const mappedServices: Service[] | null = services?.map((row) => ({ title: text(row.title), description: text(row.description) })) ?? null;
  const mappedSteps: ProcessStep[] | null = process?.map((row) => ({ title: text(row.title), detail: text(row.detail) })) ?? null;
  const mappedSocialLinks: SocialLink[] | null = socialLinks?.map((row) => ({ label: text(row.label), url: text(row.url) })) ?? null;
  const mappedFaqs: PortfolioFaq[] | null = faqs?.map((row) => ({ question: text(row.question), answer: text(row.answer) })) ?? null;

  return {
    ...site,
    lanyard: lanyard ? {
      frontImage: `/api/v1/lanyard/card.svg?side=front&v=${encodeURIComponent(text(lanyard.updated_at))}`,
      backImage: `/api/v1/lanyard/card.svg?side=back&v=${encodeURIComponent(text(lanyard.updated_at))}`,
      strapImage: site.lanyard.strapImage
    } : site.lanyard,
    profile: profile ? {
      ...site.profile,
      displayName: text(profile.display_name).trim() || text(profile.full_name).trim() || site.profile.displayName,
      headline: text(profile.headline).trim() || site.profile.headline,
      introduction: text(profile.intro, site.profile.introduction),
      biography: text(profile.biography, site.profile.biography),
      email: text(profile.email, site.profile.email),
      location: text(profile.location, site.profile.location),
      seoTitle: text(profile.seo_title) || undefined,
      seoDescription: text(profile.seo_description) || undefined
    } : site.profile,
    projects,
    certificates,
    capabilities: skills?.map((row) => text(row.name)).filter(Boolean) ?? site.capabilities,
    experiences: mappedExperiences ?? site.experiences,
    socialLinks: mappedSocialLinks ?? site.socialLinks,
    services: mappedServices ?? site.services,
    processSteps: mappedSteps ?? site.processSteps,
    faqs: mappedFaqs ?? site.faqs,
    presentation: presentation ? {
      heroEyebrow: text(presentation.hero_eyebrow),
      heroTitle: text(presentation.hero_title),
      heroEmphasis: text(presentation.hero_emphasis),
      workIntro: text(presentation.work_intro),
      servicesIntro: text(presentation.services_intro),
      contactIntro: text(presentation.contact_intro)
    } : undefined
  };
});
