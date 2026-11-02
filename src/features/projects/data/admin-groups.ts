import "server-only";

import { postgresQuery } from "@/lib/postgres";
import type { ProjectLocale } from "@/features/projects/model";

type Row = Record<string, unknown>;
const str = (value: unknown) => typeof value === "string" ? value : "";
const num = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;

export type AdminProjectGroup = {
  id: string;
  slug: string;
  sortOrder: number;
  isPublic: boolean;
  updatedAt: string;
  translations: { vi: { name: string; description: string }; en: { name: string; description: string } | null };
  counts: { draft: number; published: number; archived: number; total: number };
};

export async function listAdminProjectGroups(): Promise<AdminProjectGroup[]> {
  const { rows } = await postgresQuery<Row>(`
    SELECT g.id, g.slug, g.sort_order, g.is_public, g.updated_at,
      g.name AS vi_name, g.description AS vi_description,
      COALESCE(jsonb_agg(jsonb_build_object(
        'locale', t.locale, 'name', t.name, 'description', t.description
      )) FILTER (WHERE t.locale IS NOT NULL), '[]'::jsonb) AS translations,
      count(DISTINCT p.id) FILTER (WHERE p.status = 'draft')::integer AS draft_count,
      count(DISTINCT p.id) FILTER (WHERE p.status = 'published')::integer AS published_count,
      count(DISTINCT p.id) FILTER (WHERE p.status = 'archived')::integer AS archived_count,
      count(DISTINCT p.id)::integer AS total_count
    FROM project_groups g
    LEFT JOIN project_group_translations t ON t.group_id = g.id
    LEFT JOIN projects p ON p.group_id = g.id
    GROUP BY g.id
    ORDER BY g.sort_order ASC, g.id ASC
  `);
  return rows.map(mapGroup);
}

function mapGroup(row: Row): AdminProjectGroup {
  const translations = (Array.isArray(row.translations) ? row.translations : []) as Row[];
  const vi = translations.find((item) => item.locale === "vi");
  const en = translations.find((item) => item.locale === "en");
  return {
    id: str(row.id), slug: str(row.slug), sortOrder: num(row.sort_order), isPublic: Boolean(row.is_public),
    updatedAt: str(row.updated_at),
    translations: {
      vi: { name: str(vi?.name ?? row.vi_name), description: str(vi?.description ?? row.vi_description) },
      en: en ? { name: str(en.name), description: str(en.description) } : null
    },
    counts: {
      draft: num(row.draft_count), published: num(row.published_count),
      archived: num(row.archived_count), total: num(row.total_count)
    }
  };
}

export async function getAdminProjectGroup(id: string): Promise<AdminProjectGroup | null> {
  const { rows } = await postgresQuery<Row>(`
    SELECT g.id, g.slug, g.sort_order, g.is_public, g.updated_at,
      g.name AS vi_name, g.description AS vi_description,
      COALESCE(jsonb_agg(jsonb_build_object(
        'locale', t.locale, 'name', t.name, 'description', t.description
      )) FILTER (WHERE t.locale IS NOT NULL), '[]'::jsonb) AS translations,
      count(DISTINCT p.id) FILTER (WHERE p.status = 'draft')::integer AS draft_count,
      count(DISTINCT p.id) FILTER (WHERE p.status = 'published')::integer AS published_count,
      count(DISTINCT p.id) FILTER (WHERE p.status = 'archived')::integer AS archived_count,
      count(DISTINCT p.id)::integer AS total_count
    FROM project_groups g
    LEFT JOIN project_group_translations t ON t.group_id = g.id
    LEFT JOIN projects p ON p.group_id = g.id
    WHERE g.id = $1::uuid
    GROUP BY g.id LIMIT 1
  `, [id]);
  return rows[0] ? mapGroup(rows[0]) : null;
}

export function adminGroupToWrite(group: AdminProjectGroup) {
  return {
    slug: group.slug,
    sortOrder: group.sortOrder,
    isPublic: group.isPublic,
    translations: group.translations
  };
}

export function localizedGroupTranslation(group: AdminProjectGroup, locale: ProjectLocale) {
  return locale === "en" && group.translations.en ? group.translations.en : group.translations.vi;
}
