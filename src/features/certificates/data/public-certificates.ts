import "server-only";

import { unstable_cache } from "next/cache";
import { postgresQuery } from "@/lib/postgres";
import type { PublicCertificate } from "@/features/certificates/model";

type Row = Record<string, unknown>;

async function readPublicCertificates(): Promise<PublicCertificate[]> {
  const result = await postgresQuery<Row>(`
    SELECT c.id, c.image_asset_id,
      COALESCE(t.alt_text, NULLIF(ma.alt_text, ''), '') AS alt_text,
      ma.width, ma.height
    FROM portfolio_certificates c
    JOIN media_assets ma ON ma.id = c.image_asset_id
    LEFT JOIN media_asset_translations t ON t.asset_id = c.image_asset_id AND t.locale = 'vi'
    WHERE c.status = 'published' AND c.published_at IS NOT NULL
    ORDER BY c.sort_order ASC, c.id ASC
  `);

  return result.rows.map((row) => ({
    id: String(row.id),
    imageUrl: `/api/v1/media/${encodeURIComponent(String(row.image_asset_id))}`,
    altText: typeof row.alt_text === "string" ? row.alt_text : "",
    width: typeof row.width === "number" ? row.width : null,
    height: typeof row.height === "number" ? row.height : null
  }));
}

const cachedPublicCertificates = unstable_cache(
  async () => readPublicCertificates(),
  ["portfolio-public-certificates-v1"],
  { revalidate: 60, tags: ["portfolio-certificates"] }
);

export async function getPublicCertificates(): Promise<PublicCertificate[]> {
  return cachedPublicCertificates();
}
