import "server-only";

import { postgresQuery } from "@/lib/postgres";
import type { ProjectItemType, ProjectLocale } from "@/features/projects/model";

type Row = Record<string, unknown>;
type Translation = {
  title: string;
  subtitle: string | null;
  summary: string;
  description: string;
  challenge: string;
  approach: string;
  outcome: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type AdminProject = {
  id: string;
  slug: string;
  itemType: ProjectItemType;
  status: "draft" | "published" | "archived";
  featured: boolean;
  sortOrder: number;
  updatedAt: string;
  publishedAt: string | null;
  groupId: string | null;
  group: { id: string; slug: string; translations: Record<ProjectLocale, { name: string; description: string }> } | null;
  clientName: string | null;
  role: string | null;
  year: number | null;
  projectUrl: string | null;
  repositoryUrl: string | null;
  coverAssetId: string | null;
  translations: { vi: Translation; en: Translation | null };
  artwork: {
    medium: string | null;
    technique: string | null;
    support: string | null;
    widthCm: number | null;
    heightCm: number | null;
    seriesName: string | null;
    createdYear: number | null;
    orientation: "portrait" | "landscape" | "square" | null;
    rightsStatus: "unverified" | "approved";
    rightsNote: string | null;
    rightsApprovedBy: string | null;
    rightsApprovedByLabel: string | null;
    rightsApprovedAt: string | null;
  } | null;
  media: Array<{
    assetId: string;
    url: string;
    mimeType: string;
    byteSize: number;
    width: number | null;
    height: number | null;
    sortOrder: number;
    translations: Record<ProjectLocale, { altText: string; caption: string | null } | null>;
  }>;
  skills: Array<{ id: string; name: string; category: string | null }>;
};

export class InvalidAdminCursorError extends Error {
  constructor() {
    super("Invalid admin cursor.");
    this.name = "InvalidAdminCursorError";
  }
}

const projectColumns = [
  "id", "slug", "title", "subtitle", "summary", "description", "challenge", "approach", "outcome",
  "client_name", "role", "year", "project_url", "repository_url", "cover_asset_id", "seo_title",
  "seo_description", "status", "featured", "sort_order", "published_at", "updated_at", "group_id", "item_type"
].join(",");

function string(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function nullableString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function nullableNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function emptyTranslation(): Translation {
  return {
    title: "", subtitle: null, summary: "", description: "", challenge: "", approach: "", outcome: "",
    seoTitle: null, seoDescription: null
  };
}

function mapTranslation(row?: Row): Translation {
  return {
    title: string(row?.title),
    subtitle: nullableString(row?.subtitle),
    summary: string(row?.summary),
    description: string(row?.description),
    challenge: string(row?.challenge),
    approach: string(row?.approach),
    outcome: string(row?.outcome),
    seoTitle: nullableString(row?.seo_title),
    seoDescription: nullableString(row?.seo_description)
  };
}

function toAdminProject(row: Row, translations: Row[], groupTranslations: Row[], mediaRows: Row[], mediaTranslations: Row[], skillRows: Row[]): AdminProject {
  const projectTranslations = translations.filter((translation) => translation.project_id === row.id);
  const viRow = projectTranslations.find((translation) => translation.locale === "vi");
  const enRow = projectTranslations.find((translation) => translation.locale === "en");
  const group = row.group && typeof row.group === "object" ? row.group as Row : null;
  const artwork = row.artwork && typeof row.artwork === "object" ? row.artwork as Row : null;
  const groupTranslationRows = groupTranslations.filter((translation) => translation.group_id === group?.id);
  const groupTranslation = (locale: ProjectLocale) => {
    const translation = groupTranslationRows.find((item) => item.locale === locale);
    return translation ? { name: string(translation.name), description: string(translation.description) }
      : locale === "vi" && group ? { name: string(group.name), description: string(group.description) }
        : null;
  };

  const media = mediaRows.filter((item) => item.project_id === row.id).map((item) => {
    const asset = item.media_assets && typeof item.media_assets === "object" ? item.media_assets as Row : {};
    const translationsForAsset = mediaTranslations.filter((translation) => translation.asset_id === item.asset_id);
    const translationsForProjectMedia = mediaTranslations.filter((translation) =>
      translation.project_id === row.id && translation.asset_id === item.asset_id
    );
    const altFor = (locale: ProjectLocale) => {
      const alt = translationsForAsset.find((translation) => translation.locale === locale);
      const caption = translationsForProjectMedia.find((translation) => translation.locale === locale);
      if (!alt && !caption && locale === "en") return null;
      return {
        altText: string(alt?.alt_text, string(asset.alt_text)),
        caption: nullableString(caption?.caption ?? item.caption)
      };
    };

    return {
      assetId: string(item.asset_id),
      url: `/api/admin/media/${encodeURIComponent(string(item.asset_id))}`,
      mimeType: string(asset.mime_type),
      byteSize: nullableNumber(asset.byte_size) ?? 0,
      width: nullableNumber(asset.width),
      height: nullableNumber(asset.height),
      sortOrder: nullableNumber(item.sort_order) ?? 0,
      translations: { vi: altFor("vi"), en: altFor("en") }
    };
  });

  const vi = viRow ? mapTranslation(viRow) : mapTranslation({
    title: row.title, subtitle: row.subtitle, summary: row.summary, description: row.description,
    challenge: row.challenge, approach: row.approach, outcome: row.outcome,
    seo_title: row.seo_title, seo_description: row.seo_description
  });

  return {
    id: string(row.id),
    slug: string(row.slug),
    itemType: row.item_type === "product" ? "product" : "project",
    status: row.status === "published" || row.status === "archived" ? row.status : "draft",
    featured: Boolean(row.featured),
    sortOrder: nullableNumber(row.sort_order) ?? 0,
    updatedAt: string(row.updated_at),
    publishedAt: nullableString(row.published_at),
    groupId: nullableString(row.group_id),
    group: group ? {
      id: string(group.id),
      slug: string(group.slug),
      translations: {
        vi: groupTranslation("vi") ?? { name: string(group.name), description: string(group.description) },
        en: groupTranslation("en") ?? { name: "", description: "" }
      }
    } : null,
    clientName: nullableString(row.client_name),
    role: nullableString(row.role),
    year: nullableNumber(row.year),
    projectUrl: nullableString(row.project_url),
    repositoryUrl: nullableString(row.repository_url),
    coverAssetId: nullableString(row.cover_asset_id),
    translations: { vi, en: enRow ? mapTranslation(enRow) : null },
    artwork: artwork ? {
      medium: nullableString(artwork.medium),
      technique: nullableString(artwork.technique),
      support: nullableString(artwork.support),
      widthCm: nullableNumber(artwork.width_cm),
      heightCm: nullableNumber(artwork.height_cm),
      seriesName: nullableString(artwork.series_name),
      createdYear: nullableNumber(artwork.created_year),
      orientation: artwork.orientation === "portrait" || artwork.orientation === "landscape" || artwork.orientation === "square"
        ? artwork.orientation : null,
      rightsStatus: artwork.rights_status === "approved" ? "approved" : "unverified",
      rightsNote: nullableString(artwork.rights_note),
      rightsApprovedBy: nullableString(artwork.rights_approved_by),
      rightsApprovedByLabel: nullableString(artwork.rights_approved_by_label),
      rightsApprovedAt: nullableString(artwork.rights_approved_at)
    } : row.item_type === "product" ? {
      medium: null, technique: null, support: null, widthCm: null, heightCm: null,
      seriesName: null, createdYear: null, orientation: null,
      rightsStatus: "unverified", rightsNote: null, rightsApprovedBy: null,
      rightsApprovedByLabel: null, rightsApprovedAt: null
    } : null,
    media,
    skills: skillRows.filter((item) => item.project_id === row.id).flatMap((item) => {
      const skill = item.skills && typeof item.skills === "object" ? item.skills as Row : null;
      return skill ? [{ id: string(skill.id), name: string(skill.name), category: nullableString(skill.category) }] : [];
    })
  };
}

async function loadRelated(projectRows: Row[]) {
  const projectIds = projectRows.map((row) => string(row.id)).filter(Boolean);
  const groupIds = [...new Set(projectRows.map((row) => {
    const group = row.group && typeof row.group === "object" ? row.group as Row : null;
    return string(group?.id);
  }).filter(Boolean))];

  if (!projectIds.length) return { translations: [], groups: [], media: [], mediaTranslations: [], skills: [] };
  const [translationRows, groupRows, mediaRows, skillRows] = await Promise.all([
    postgresQuery<Row>("SELECT project_id, locale, title, subtitle, summary, description, challenge, approach, outcome, seo_title, seo_description FROM project_translations WHERE project_id = ANY($1::uuid[])", [projectIds]),
    groupIds.length
      ? postgresQuery<Row>("SELECT group_id, locale, name, description FROM project_group_translations WHERE group_id = ANY($1::uuid[])", [groupIds])
      : Promise.resolve({ rows: [] as Row[] }),
    postgresQuery<Row>(`SELECT pm.project_id, pm.asset_id, pm.caption, pm.sort_order,
        to_jsonb(ma) AS media_assets
      FROM project_media pm JOIN media_assets ma ON ma.id = pm.asset_id
      WHERE pm.project_id = ANY($1::uuid[]) ORDER BY pm.sort_order, pm.asset_id`, [projectIds]),
    postgresQuery<Row>(`SELECT ps.project_id, ps.skill_id,
        jsonb_build_object('id', s.id, 'name', s.name, 'category', s.category, 'sort_order', s.sort_order) AS skills
      FROM project_skills ps JOIN skills s ON s.id = ps.skill_id
      WHERE ps.project_id = ANY($1::uuid[])`, [projectIds])
  ]);

  const media = mediaRows.rows;
  const assetIds = [...new Set(media.map((row) => string(row.asset_id)).filter(Boolean))];
  const mediaTranslationRows = assetIds.length ? await postgresQuery<Row>(
    "SELECT asset_id, locale, alt_text FROM media_asset_translations WHERE asset_id = ANY($1::uuid[])", [assetIds]
  ) : { rows: [] as Row[] };
  const projectMediaTranslationRows = assetIds.length ? await postgresQuery<Row>(
    "SELECT project_id, asset_id, locale, caption FROM project_media_translations WHERE project_id = ANY($1::uuid[]) AND asset_id = ANY($2::uuid[])",
    [projectIds, assetIds]
  ) : { rows: [] as Row[] };

  return {
    translations: translationRows.rows,
    groups: groupRows.rows,
    media,
    mediaTranslations: [...mediaTranslationRows.rows, ...projectMediaTranslationRows.rows],
    skills: skillRows.rows
  };
}

function cursorDecode(cursor: string | null | undefined) {
  if (!cursor) return null;
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { updatedAt?: string; id?: string };
    if (!value.updatedAt || Number.isNaN(Date.parse(value.updatedAt)) || !value.id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.id)) {
      throw new InvalidAdminCursorError();
    }
    return value;
  } catch (error) {
    if (error instanceof InvalidAdminCursorError) throw error;
    throw new InvalidAdminCursorError();
  }
}

function cursorEncode(row: Row) {
  return Buffer.from(JSON.stringify({ updatedAt: row.updated_at, id: row.id })).toString("base64url");
}

export async function listAdminProjects(filters: {
  itemType?: ProjectItemType;
  status?: "draft" | "published" | "archived";
  group?: string;
  query?: string;
  featured?: boolean;
  limit: number;
  cursor?: string | null;
}) {
  const values: unknown[] = [];
  const conditions: string[] = [];
  const add = (condition: (position: number) => string, value: unknown) => {
    values.push(value);
    conditions.push(condition(values.length));
  };
  if (filters.itemType) add((n) => `p.item_type = $${n}`, filters.itemType);
  if (filters.status) add((n) => `p.status = $${n}`, filters.status);
  if (filters.featured !== undefined) add((n) => `p.featured = $${n}`, filters.featured);
  if (filters.group) add((n) => `EXISTS (SELECT 1 FROM project_groups gf WHERE gf.id = p.group_id AND gf.slug = $${n})`, filters.group);
  const q = filters.query?.trim().replace(/[,*()\\]/g, " ").replace(/\s+/g, " ").slice(0, 120);
  if (q) {
    const position = values.length + 1;
    const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    values.push(pattern);
    conditions.push(`(p.title ILIKE $${position} ESCAPE E'\\\\' OR p.slug ILIKE $${position} ESCAPE E'\\\\' OR p.summary ILIKE $${position} ESCAPE E'\\\\' OR EXISTS (SELECT 1 FROM project_translations pt WHERE pt.project_id = p.id AND (pt.title ILIKE $${position} ESCAPE E'\\\\' OR pt.summary ILIKE $${position} ESCAPE E'\\\\')))`);
  }
  const countValues = [...values];
  const countWhere = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const cursor = cursorDecode(filters.cursor);
  if (cursor) {
    const updatedAt = values.length + 1;
    const id = values.length + 2;
    values.push(cursor.updatedAt, cursor.id);
    conditions.push(`(p.updated_at < $${updatedAt}::timestamptz OR (p.updated_at = $${updatedAt}::timestamptz AND p.id > $${id}::uuid))`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const countResult = await postgresQuery<{ total: string }>(`SELECT count(*)::text AS total FROM projects p ${countWhere}`, countValues);
  const pageValues = [...values, filters.limit + 1];
  const rowsResult = await postgresQuery<Row>(`SELECT p.${projectColumns.split(",").join(", p.")},
      to_jsonb(g) AS "group", to_jsonb(a) AS artwork
    FROM projects p
    LEFT JOIN project_groups g ON g.id = p.group_id
    LEFT JOIN project_artwork_details a ON a.project_id = p.id
    ${where}
    ORDER BY p.updated_at DESC, p.id ASC
    LIMIT $${pageValues.length}`, pageValues);
  const rows = rowsResult.rows;
  const hasMore = rows.length > filters.limit;
  const pageRows = hasMore ? rows.slice(0, filters.limit) : rows;
  const related = await loadRelated(pageRows);
  const data = pageRows.map((row) => toAdminProject(
    row, related.translations, related.groups, related.media, related.mediaTranslations, related.skills
  ));

  return {
    data,
    pagination: {
      limit: filters.limit,
      total: Number(countResult.rows[0]?.total ?? data.length),
      nextCursor: hasMore && pageRows.length ? cursorEncode(pageRows[pageRows.length - 1]) : null
    }
  };
}

export async function getAdminProjectById(id: string): Promise<AdminProject | null> {
  const result = await postgresQuery<Row>(`SELECT p.${projectColumns.split(",").join(", p.")},
      to_jsonb(g) AS "group", to_jsonb(a) AS artwork
    FROM projects p
    LEFT JOIN project_groups g ON g.id = p.group_id
    LEFT JOIN project_artwork_details a ON a.project_id = p.id
    WHERE p.id = $1::uuid LIMIT 1`, [id]);
  const row = result.rows[0];
  if (!row) return null;
  const related = await loadRelated([row]);
  return toAdminProject(row, related.translations, related.groups, related.media, related.mediaTranslations, related.skills);
}

export function adminProjectToWrite(project: AdminProject) {
  return {
    slug: project.slug,
    itemType: project.itemType,
    groupId: project.groupId,
    clientName: project.clientName,
    role: project.role,
    year: project.year,
    projectUrl: project.projectUrl,
    repositoryUrl: project.repositoryUrl,
    coverAssetId: project.coverAssetId,
    featured: project.featured,
    sortOrder: project.sortOrder,
    translations: project.translations,
    artwork: project.artwork ? {
      medium: project.artwork.medium,
      technique: project.artwork.technique,
      support: project.artwork.support,
      widthCm: project.artwork.widthCm,
      heightCm: project.artwork.heightCm,
      seriesName: project.artwork.seriesName,
      createdYear: project.artwork.createdYear,
      orientation: project.artwork.orientation,
      rightsNote: project.artwork.rightsNote
    } : null,
    skills: project.skills.map((skill) => skill.id)
  };
}
