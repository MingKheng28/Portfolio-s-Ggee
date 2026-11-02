import "server-only";

import { supabaseRpc } from "@/lib/supabase-rest";
import type {
  Project,
  ProjectGroup,
  ProjectListFilters,
  ProjectListResult,
  ProjectLocale
} from "@/features/projects/model";

type Cursor = {
  featured: boolean;
  sortOrder: number;
  publishedAt: string;
  id: string;
};

type RpcPage = {
  data?: Record<string, unknown>[];
  total?: number;
  hasMore?: boolean;
  next?: Cursor | null;
};

export class InvalidProjectCursorError extends Error {
  constructor() {
    super("Invalid project cursor.");
    this.name = "InvalidProjectCursorError";
  }
}

function decodeCursor(value: string | null | undefined): Cursor | null {
  if (!value) return null;
  try {
    const decoded = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<Cursor>;
    if (typeof decoded.featured !== "boolean"
      || !Number.isInteger(decoded.sortOrder)
      || typeof decoded.publishedAt !== "string"
      || Number.isNaN(Date.parse(decoded.publishedAt))
      || typeof decoded.id !== "string"
      || !/^[0-9a-f-]{36}$/i.test(decoded.id)) throw new InvalidProjectCursorError();
    return decoded as Cursor;
  } catch {
    throw new InvalidProjectCursorError();
  }
}

function encodeCursor(cursor: Cursor | null | undefined) {
  return cursor ? Buffer.from(JSON.stringify(cursor)).toString("base64url") : null;
}

function nullableString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function numberOrNull(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function mapProject(row: Record<string, unknown>): Project {
  const cover = row.cover && typeof row.cover === "object" ? row.cover as Record<string, unknown> : null;
  const group = row.group && typeof row.group === "object" ? row.group as Record<string, unknown> : null;
  const artwork = row.artwork && typeof row.artwork === "object" ? row.artwork as Record<string, unknown> : null;
  const media = Array.isArray(row.media) ? row.media as Project["media"] : undefined;

  const mappedCover = cover ? {
    url: String(cover.url ?? ""),
    alt: String(cover.alt ?? ""),
    width: numberOrNull(cover.width),
    height: numberOrNull(cover.height),
    fallbackUsed: Boolean(cover.fallbackUsed)
  } : null;
  const mappedGroup = group ? {
    slug: String(group.slug ?? ""),
    name: String(group.name ?? ""),
    description: String(group.description ?? "")
  } : null;

  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    subtitle: nullableString(row.subtitle),
    summary: String(row.summary ?? ""),
    description: String(row.description ?? ""),
    itemType: row.itemType === "product" ? "product" : "project",
    group: mappedGroup,
    groupName: mappedGroup?.name,
    category: mappedGroup?.name,
    year: numberOrNull(row.year),
    role: nullableString(row.role),
    challenge: String(row.challenge ?? ""),
    approach: String(row.approach ?? ""),
    outcome: String(row.outcome ?? ""),
    technologies: Array.isArray(row.skills) ? row.skills.filter((skill): skill is string => typeof skill === "string") : [],
    cover: mappedCover,
    coverImage: mappedCover?.url,
    coverAlt: mappedCover?.alt,
    media,
    artwork: artwork ? {
      medium: nullableString(artwork.medium),
      technique: nullableString(artwork.technique),
      support: nullableString(artwork.support),
      widthCm: numberOrNull(artwork.widthCm),
      heightCm: numberOrNull(artwork.heightCm),
      seriesName: nullableString(artwork.seriesName),
      createdYear: numberOrNull(artwork.createdYear),
      orientation: artwork.orientation === "portrait" || artwork.orientation === "landscape" || artwork.orientation === "square"
        ? artwork.orientation
        : null
    } : null,
    projectUrl: nullableString(row.projectUrl),
    repositoryUrl: nullableString(row.repositoryUrl),
    featured: Boolean(row.featured),
    locale: row.locale === "en" ? "en" : "vi",
    contentLocale: row.contentLocale === "en" ? "en" : "vi",
    fallbackUsed: Boolean(row.fallbackUsed),
    seoTitle: nullableString(row.seoTitle),
    seoDescription: nullableString(row.seoDescription)
  };
}

export async function getPublicProjectList(filters: ProjectListFilters): Promise<ProjectListResult> {
  const limit = Math.min(Math.max(filters.limit ?? 12, 1), 48);
  const page = await supabaseRpc<RpcPage>("portfolio_public_projects", {
    p_locale: filters.locale,
    p_item_type: filters.itemType ?? null,
    p_group_slug: filters.group ?? null,
    p_query: filters.query?.trim().slice(0, 120) || null,
    p_featured: filters.featured ?? null,
    p_limit: limit,
    p_after: decodeCursor(filters.cursor)
  });
  const result = page.data ?? {};

  return {
    data: Array.isArray(result.data) ? result.data.map(mapProject) : [],
    locale: filters.locale,
    pagination: {
      limit,
      total: numberOrNull(result.total) ?? 0,
      nextCursor: result.hasMore ? encodeCursor(result.next) : null
    }
  };
}

export async function getPublicProjectGroups(locale: ProjectLocale, itemType?: "project" | "product") {
  const result = await supabaseRpc<{ locale?: ProjectLocale; data?: Record<string, unknown>[] }>(
    "portfolio_public_project_groups",
    { p_locale: locale, p_item_type: itemType ?? null }
  );
  return (result.data?.data ?? []).map((row): ProjectGroup => ({
    slug: String(row.slug ?? ""),
    name: String(row.name ?? ""),
    description: String(row.description ?? ""),
    publishedCount: numberOrNull(row.publishedCount) ?? 0,
    contentLocale: row.contentLocale === "en" ? "en" : "vi",
    fallbackUsed: Boolean(row.fallbackUsed)
  }));
}

export async function getPublicProjectBySlug(slug: string, locale: ProjectLocale): Promise<Project | null> {
  const result = await supabaseRpc<Record<string, unknown>>("portfolio_public_project_detail", {
    p_slug: slug,
    p_locale: locale
  });
  return result.data && typeof result.data === "object" ? mapProject(result.data) : null;
}
