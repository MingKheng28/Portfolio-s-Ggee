import "server-only";

import { cache } from "react";
import { site } from "@/features/portfolio/content/site";
import type { Experience, PortfolioContent, PortfolioFaq, ProcessStep, Service, SocialLink } from "@/features/portfolio/model";
import type { Project } from "@/features/projects/model";
import { getSupabaseStatus, supabaseRest } from "@/lib/supabase-rest";

type Row = Record<string, unknown>;

async function readRows(path: string): Promise<Row[] | null> {
  try {
    const result = await supabaseRest<Row[]>(path);
    return Array.isArray(result.data) ? result.data : [];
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
  const order = "&status=eq.published&order=featured.desc,sort_order.asc,published_at.desc";
  const extendedRows = await readRows(`projects?select=id,slug,title,subtitle,summary,challenge,approach,outcome,role,year,project_url,repository_url,cover_asset_id,status,featured,sort_order,group_id,item_type${order}`);
  const rows = extendedRows ?? await readRows(`projects?select=id,slug,title,subtitle,summary,challenge,approach,outcome,role,year,project_url,repository_url,cover_asset_id,status,featured,sort_order${order}`);
  if (rows === null) return site.projects;
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id).filter((id): id is string => typeof id === "string");
  const inFilter = ids.length ? `in.(${ids.join(",")})` : "in.(null)";
  const assetIds = rows.map((row) => row.cover_asset_id).filter((id): id is string => typeof id === "string");
  const [groups, skills, joins, assets] = await Promise.all([
    readRows("project_groups?select=id,name,slug&is_public=eq.true"),
    readRows("skills?select=id,name&is_public=eq.true"),
    readRows(`project_skills?select=project_id,skill_id&project_id=${inFilter}`),
    readRows(assetIds.length
      ? `media_assets?select=id,storage_key,alt_text&id=in.(${assetIds.join(",")})`
      : "media_assets?select=id,storage_key,alt_text&limit=0")
  ]);

  const groupById = new Map((groups ?? []).map((row) => [String(row.id), row]));
  const skillById = new Map((skills ?? []).map((row) => [String(row.id), text(row.name)]));
  const assetById = new Map((assets ?? []).map((row) => [String(row.id), row]));
  const skillsByProject = new Map<string, string[]>();
  (joins ?? []).forEach((row) => {
    if (typeof row.project_id !== "string" || typeof row.skill_id !== "string") return;
    const names = skillsByProject.get(row.project_id) ?? [];
    const name = skillById.get(row.skill_id);
    if (name) names.push(name);
    skillsByProject.set(row.project_id, names);
  });

  return rows.map((row) => {
    const group = typeof row.group_id === "string" ? groupById.get(row.group_id) : undefined;
    const asset = typeof row.cover_asset_id === "string" ? assetById.get(row.cover_asset_id) : undefined;
    return {
      slug: text(row.slug),
      title: text(row.title),
      groupName: group ? text(group.name) : undefined,
      category: group ? text(group.name) : undefined,
      itemType: row.item_type === "product" ? "product" : "project",
      year: typeof row.year === "number" ? row.year : undefined,
      summary: text(row.summary),
      role: text(row.role) || undefined,
      challenge: text(row.challenge) || undefined,
      approach: text(row.approach) || undefined,
      outcome: text(row.outcome) || undefined,
      technologies: skillsByProject.get(String(row.id)) ?? [],
      coverImage: publicImageUrl(asset?.storage_key),
      coverAlt: text(asset?.alt_text) || undefined,
      projectUrl: text(row.project_url) || undefined,
      repositoryUrl: text(row.repository_url) || undefined,
      featured: row.featured === true
    } satisfies Project;
  });
}

export const getPortfolioContent = cache(async (): Promise<PortfolioContent> => {
  const connection = getSupabaseStatus();
  if (!connection.urlConfigured || !connection.adminKeyConfigured) return site;

  const [profiles, settings, projects, skills, services, process, experiences, socialLinks, faqs] = await Promise.all([
    readRows("portfolio_profile?select=full_name,display_name,headline,intro,biography,email,location,availability,seo_title,seo_description&id=eq.1"),
    readRows("site_settings?select=hero_eyebrow,hero_title,hero_emphasis,work_intro,services_intro,contact_intro&id=eq.1"),
    readProjects(),
    readRows("skills?select=name&is_public=eq.true&order=sort_order.asc,name.asc"),
    readRows("services?select=title,description&is_public=eq.true&order=sort_order.asc,title.asc"),
    readRows("process_steps?select=title,detail&is_public=eq.true&order=sort_order.asc,title.asc"),
    readRows("experiences?select=organization,role,description,started_on,ended_on&is_public=eq.true&order=sort_order.asc,started_on.desc"),
    readRows("social_links?select=label,url&is_public=eq.true&order=sort_order.asc,label.asc"),
    readRows("faqs?select=question,answer&is_public=eq.true&order=sort_order.asc,id.asc")
  ]);

  const profile = profiles?.[0];
  const presentation = settings?.[0];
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
    profile: profile ? {
      ...site.profile,
      displayName: text(profile.display_name).trim() || site.profile.displayName,
      headline: text(profile.headline).trim() || site.profile.headline,
      introduction: text(profile.intro, site.profile.introduction),
      biography: text(profile.biography, site.profile.biography),
      email: text(profile.email, site.profile.email),
      location: text(profile.location, site.profile.location),
      seoTitle: text(profile.seo_title) || undefined,
      seoDescription: text(profile.seo_description) || undefined
    } : site.profile,
    projects,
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
