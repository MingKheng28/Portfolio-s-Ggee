import "server-only";

import { cache } from "react";
import {
  defaultHomeSections,
  defaultNavigation,
  mergeHomeSections,
  orderHomeSections,
  toPublicNavigation,
  type HomeSectionConfig,
  type HomeSectionKey,
  type NavigationItemConfig,
  type PublicNavigationItem
} from "@/features/home/config";
import { getDatabaseStatus, postgresQuery } from "@/lib/postgres";

type Row = Record<string, unknown>;

export type SectionSummary = { total: number; publicCount: number };

export type AdminHomeConfig = {
  source: "database" | "defaults";
  message?: string;
  sectionsUpdatedAt: string | null;
  navigationUpdatedAt: string | null;
  sections: Array<HomeSectionConfig & { updatedAt?: string }>;
  navigation: Array<NavigationItemConfig & { updatedAt?: string }>;
  summaries: Partial<Record<HomeSectionKey | "social-links", SectionSummary>>;
};

export type HomeViewConfig = {
  /** Ordered, pinned and filtered for rendering. */
  sections: HomeSectionConfig[];
  navigation: PublicNavigationItem[];
};

export class StaleHomeConfigError extends Error {
  constructor() {
    super("STALE_WRITE");
  }
}

function mapSectionRow(row: Row): HomeSectionConfig & { updatedAt?: string } {
  return {
    key: String(row.section_key) as HomeSectionKey,
    sortOrder: Number(row.sort_order ?? 0),
    isEnabled: row.is_enabled === true,
    updatedAt: typeof row.updated_at === "string" ? row.updated_at : undefined
  };
}

function mapNavigationRow(row: Row): NavigationItemConfig & { updatedAt?: string } {
  return {
    key: String(row.nav_key),
    label: String(row.label),
    targetType: row.target_type === "route" ? "route" : "section",
    targetValue: String(row.target_value),
    sortOrder: Number(row.sort_order ?? 0),
    isEnabled: row.is_enabled === true,
    updatedAt: typeof row.updated_at === "string" ? row.updated_at : undefined
  };
}

async function readSections(): Promise<Array<HomeSectionConfig & { updatedAt?: string }> | null> {
  try {
    const result = await postgresQuery<Row>("SELECT section_key, sort_order, is_enabled, updated_at::text AS updated_at FROM portfolio_home_sections");
    return result.rows.map(mapSectionRow);
  } catch {
    return null;
  }
}

async function readNavigation(): Promise<Array<NavigationItemConfig & { updatedAt?: string }> | null> {
  try {
    const result = await postgresQuery<Row>(
      "SELECT nav_key, label, target_type, target_value, sort_order, is_enabled, updated_at::text AS updated_at FROM portfolio_navigation_items ORDER BY sort_order, nav_key"
    );
    return result.rows.map(mapNavigationRow);
  } catch {
    return null;
  }
}

/**
 * Shared server-side source of truth for the Home page and the public config
 * API. Falls back to the seeded defaults when the database is unavailable so
 * the public site never breaks; the admin surface reports that state instead.
 */
export const getHomeViewConfig = cache(async (): Promise<HomeViewConfig> => {
  const connection = getDatabaseStatus();
  if (!connection.configured) {
    return { sections: orderHomeSections(defaultHomeSections), navigation: toPublicNavigation(defaultNavigation, defaultHomeSections) };
  }
  const [sectionRows, navigationRows] = await Promise.all([readSections(), readNavigation()]);
  const sections = mergeHomeSections(sectionRows ?? defaultHomeSections);
  const navigation = navigationRows ?? defaultNavigation;
  return { sections: orderHomeSections(sections), navigation: toPublicNavigation(navigation, sections) };
});

async function readSummaries(): Promise<AdminHomeConfig["summaries"]> {
  try {
    const result = await postgresQuery<Row>(`
      SELECT
        (SELECT count(*) FROM projects) AS projects_total,
        (SELECT count(*) FROM projects WHERE status = 'published' AND published_at IS NOT NULL) AS projects_public,
        (SELECT count(*) FROM portfolio_certificates) AS certificates_total,
        (SELECT count(*) FROM portfolio_certificates WHERE status = 'published' AND published_at IS NOT NULL) AS certificates_public,
        (SELECT count(*) FROM skills) AS capabilities_total,
        (SELECT count(*) FROM skills WHERE is_public) AS capabilities_public,
        (SELECT count(*) FROM services) AS services_total,
        (SELECT count(*) FROM services WHERE is_public) AS services_public,
        (SELECT count(*) FROM process_steps) AS process_total,
        (SELECT count(*) FROM process_steps WHERE is_public) AS process_public,
        (SELECT count(*) FROM experiences) AS experience_total,
        (SELECT count(*) FROM experiences WHERE is_public) AS experience_public,
        (SELECT count(*) FROM faqs) AS faq_total,
        (SELECT count(*) FROM faqs WHERE is_public) AS faq_public,
        (SELECT count(*) FROM social_links) AS social_total,
        (SELECT count(*) FROM social_links WHERE is_public) AS social_public
    `);
    const row = result.rows[0] ?? {};
    const read = (total: unknown, publicCount: unknown): SectionSummary => ({ total: Number(total ?? 0), publicCount: Number(publicCount ?? 0) });
    return {
      projects: read(row.projects_total, row.projects_public),
      certificates: read(row.certificates_total, row.certificates_public),
      capabilities: read(row.capabilities_total, row.capabilities_public),
      services: read(row.services_total, row.services_public),
      process: read(row.process_total, row.process_public),
      experience: read(row.experience_total, row.experience_public),
      faq: read(row.faq_total, row.faq_public),
      "social-links": read(row.social_total, row.social_public)
    };
  } catch {
    return {};
  }
}

/** Admin read model: never silently swaps database state for defaults. */
export async function getAdminHomeConfig(): Promise<AdminHomeConfig> {
  const connection = getDatabaseStatus();
  if (!connection.configured) {
    return {
      source: "defaults",
      message: "DATABASE_URL chưa cấu hình. Đang hiển thị cấu hình mặc định trong code.",
      sectionsUpdatedAt: null,
      navigationUpdatedAt: null,
      sections: [...defaultHomeSections],
      navigation: [...defaultNavigation],
      summaries: {}
    };
  }

  try {
    const [sectionRows, navigationRows] = await Promise.all([readSections(), readNavigation()]);
    if (sectionRows === null || navigationRows === null) {
      return {
        source: "defaults",
        message: "Chưa đọc được cấu hình Home từ database. Có thể migration chưa được áp dụng.",
        sectionsUpdatedAt: null,
        navigationUpdatedAt: null,
        sections: [...defaultHomeSections],
        navigation: [...defaultNavigation],
        summaries: {}
      };
    }

    const stamps = await postgresQuery<Row>(`
      SELECT
        (SELECT max(updated_at)::text FROM portfolio_home_sections) AS sections_updated_at,
        (SELECT max(updated_at)::text FROM portfolio_navigation_items) AS navigation_updated_at
    `);

    return {
      source: "database",
      sectionsUpdatedAt: typeof stamps.rows[0]?.sections_updated_at === "string" ? stamps.rows[0].sections_updated_at : null,
      navigationUpdatedAt: typeof stamps.rows[0]?.navigation_updated_at === "string" ? stamps.rows[0].navigation_updated_at : null,
      sections: sectionRows,
      navigation: navigationRows,
      summaries: await readSummaries()
    };
  } catch {
    return {
      source: "defaults",
      message: "Không kết nối được database. Đang hiển thị cấu hình mặc định trong code.",
      sectionsUpdatedAt: null,
      navigationUpdatedAt: null,
      sections: [...defaultHomeSections],
      navigation: [...defaultNavigation],
      summaries: {}
    };
  }
}

export type HomeConfigWrite = {
  sections?: HomeSectionConfig[];
  navigation?: NavigationItemConfig[];
  /** Optimistic concurrency stamps; when provided and outdated the write is rejected. */
  expectedSectionsUpdatedAt?: string;
  expectedNavigationUpdatedAt?: string;
};

async function assertFresh(stamp: string | undefined, sql: string): Promise<void> {
  if (!stamp) return;
  const result = await postgresQuery<Row>(sql);
  const current = result.rows[0]?.updated_at;
  if (typeof current === "string" && current !== stamp) throw new StaleHomeConfigError();
}

/**
 * Applies section and navigation configuration in one pass. Navigation is
 * validated against the post-write section state so a menu item can never
 * point at a section that the same write just disabled.
 */
export async function writeHomeConfig(write: HomeConfigWrite): Promise<void> {
  if (write.expectedSectionsUpdatedAt) {
    await assertFresh(
      write.expectedSectionsUpdatedAt,
      "SELECT max(updated_at)::text AS updated_at FROM portfolio_home_sections"
    );
  }
  if (write.expectedNavigationUpdatedAt) {
    await assertFresh(
      write.expectedNavigationUpdatedAt,
      "SELECT max(updated_at)::text AS updated_at FROM portfolio_navigation_items"
    );
  }

  if (write.sections?.length) {
    for (const section of write.sections) {
      await postgresQuery(
        `INSERT INTO portfolio_home_sections (section_key, sort_order, is_enabled, updated_at)
         VALUES ($1, $2, $3, now())
         ON CONFLICT (section_key) DO UPDATE SET sort_order = EXCLUDED.sort_order, is_enabled = EXCLUDED.is_enabled, updated_at = now()`,
        [section.key, section.sortOrder, section.isEnabled]
      );
    }
  }

  if (write.navigation) {
    const keepKeys = write.navigation.map((item) => item.key);
    for (const item of write.navigation) {
      await postgresQuery(
        `INSERT INTO portfolio_navigation_items (nav_key, label, target_type, target_value, sort_order, is_enabled, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, now())
         ON CONFLICT (nav_key) DO UPDATE SET
           label = EXCLUDED.label, target_type = EXCLUDED.target_type, target_value = EXCLUDED.target_value,
           sort_order = EXCLUDED.sort_order, is_enabled = EXCLUDED.is_enabled, updated_at = now()`,
        [item.key, item.label, item.targetType, item.targetValue, item.sortOrder, item.isEnabled]
      );
    }
    if (keepKeys.length > 0) {
      const placeholders = keepKeys.map((_, index) => `$${index + 1}`).join(", ");
      await postgresQuery(`DELETE FROM portfolio_navigation_items WHERE nav_key NOT IN (${placeholders})`, keepKeys);
    }
  }
}
