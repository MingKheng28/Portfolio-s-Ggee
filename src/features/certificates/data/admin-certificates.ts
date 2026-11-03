import "server-only";

import { postgresQuery } from "@/lib/postgres";
import type {
  AdminCertificate,
  AdminCertificateWrite,
  CertificateStatus,
  CertificateType
} from "@/features/certificates/model";

type Row = Record<string, unknown>;

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const selectColumns = `
  c.id, c.label, c.certificate_type, c.status, c.sort_order,
  c.published_at::text AS published_at, c.created_at::text AS created_at, c.updated_at::text AS updated_at,
  ma.id AS asset_id, ma.mime_type, ma.byte_size, ma.width AS asset_width, ma.height AS asset_height,
  COALESCE(t.alt_text, NULLIF(ma.alt_text, '')) AS alt_text
`;

const fromClause = `
  FROM portfolio_certificates c
  JOIN media_assets ma ON ma.id = c.image_asset_id
  LEFT JOIN media_asset_translations t ON t.asset_id = c.image_asset_id AND t.locale = 'vi'
`;

export class InvalidAdminCursorError extends Error {
  constructor() {
    super("Invalid admin cursor.");
    this.name = "InvalidAdminCursorError";
  }
}

export class CertificateStaleWriteError extends Error {
  constructor() {
    super("STALE_WRITE");
    this.name = "CertificateStaleWriteError";
  }
}

export class CertificateMediaRuleError extends Error {
  constructor(code: "CERTIFICATE_IMAGE_ALT_REQUIRED" | "CERTIFICATE_IMAGE_METADATA_INCOMPLETE" | "CERTIFICATE_IMAGE_MIME_UNSUPPORTED" | "CERTIFICATE_IMAGE_MISSING") {
    super(code);
    this.name = "CertificateMediaRuleError";
  }
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function mapRow(row: Row): AdminCertificate {
  return {
    id: String(row.id),
    label: String(row.label ?? ""),
    certificateType: (row.certificate_type === "degree" || row.certificate_type === "award"
      ? row.certificate_type
      : "certificate") as CertificateType,
    status: (row.status === "published" || row.status === "archived" ? row.status : "draft") as CertificateStatus,
    sortOrder: Number(row.sort_order ?? 0),
    publishedAt: typeof row.published_at === "string" && row.published_at ? row.published_at : null,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
    image: row.asset_id ? {
      assetId: String(row.asset_id),
      url: `/api/admin/media/${encodeURIComponent(String(row.asset_id))}`,
      mimeType: String(row.mime_type ?? ""),
      byteSize: Number(row.byte_size ?? 0),
      width: row.asset_width === null || row.asset_width === undefined ? null : Number(row.asset_width),
      height: row.asset_height === null || row.asset_height === undefined ? null : Number(row.asset_height),
      altText: typeof row.alt_text === "string" ? row.alt_text : ""
    } : null
  };
}

function cursorDecode(cursor: string | null | undefined) {
  if (!cursor) return null;
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { updatedAt?: string; id?: string };
    if (!value.updatedAt || Number.isNaN(Date.parse(value.updatedAt)) || !value.id || !uuidPattern.test(value.id)) {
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

export async function listAdminCertificates(filters: {
  status?: CertificateStatus;
  type?: CertificateType;
  limit: number;
  cursor?: string | null;
}) {
  const values: unknown[] = [];
  const conditions: string[] = [];
  const add = (condition: (position: number) => string, value: unknown) => {
    values.push(value);
    conditions.push(condition(values.length));
  };
  if (filters.status) add((n) => `c.status = $${n}`, filters.status);
  if (filters.type) add((n) => `c.certificate_type = $${n}`, filters.type);

  const countValues = [...values];
  const countWhere = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const cursor = cursorDecode(filters.cursor);
  if (cursor) {
    const updatedAt = values.length + 1;
    const id = values.length + 2;
    values.push(cursor.updatedAt, cursor.id);
    conditions.push(`(c.updated_at < $${updatedAt}::timestamptz OR (c.updated_at = $${updatedAt}::timestamptz AND c.id > $${id}::uuid))`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const countResult = await postgresQuery<{ total: string }>(`SELECT count(*)::text AS total FROM portfolio_certificates c ${countWhere}`, countValues);
  const pageValues = [...values, filters.limit + 1];
  const rowsResult = await postgresQuery<Row>(`
    SELECT ${selectColumns} ${fromClause}
    ${where}
    ORDER BY c.updated_at DESC, c.id ASC
    LIMIT $${pageValues.length}
  `, pageValues);

  const rows = rowsResult.rows;
  const hasMore = rows.length > filters.limit;
  const pageRows = hasMore ? rows.slice(0, filters.limit) : rows;

  return {
    data: pageRows.map(mapRow),
    pagination: {
      limit: filters.limit,
      total: Number(countResult.rows[0]?.total ?? pageRows.length),
      nextCursor: hasMore && pageRows.length ? cursorEncode(pageRows[pageRows.length - 1]) : null
    }
  };
}

export async function getAdminCertificateById(id: string): Promise<AdminCertificate | null> {
  const result = await postgresQuery<Row>(`SELECT ${selectColumns} ${fromClause} WHERE c.id = $1::uuid LIMIT 1`, [id]);
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

async function requireCertificate(client: { query: (sql: string, values?: unknown[]) => Promise<{ rows: Row[] }> }, id: string) {
  const result = await client.query(`SELECT ${selectColumns} ${fromClause} WHERE c.id = $1::uuid LIMIT 1 FOR UPDATE OF c`, [id]);
  return result.rows[0] ?? null;
}

export async function createAdminCertificate(input: AdminCertificateWrite): Promise<AdminCertificate> {
  const result = await postgresQuery<Row>(`
    INSERT INTO portfolio_certificates (label, certificate_type, image_asset_id, sort_order)
    VALUES ($1, $2, $3::uuid, $4)
    RETURNING id
  `, [input.label, input.certificateType, input.imageAssetId, input.sortOrder]);
  const id = result.rows[0] ? String(result.rows[0].id) : "";
  const created = id ? await getAdminCertificateById(id) : null;
  if (!created) throw new Error("Certificate create returned no record.");
  return created;
}

export async function updateAdminCertificate(
  id: string,
  input: AdminCertificateWrite,
  expectedUpdatedAt: string
): Promise<AdminCertificate> {
  const { getPostgresPool } = await import("@/lib/postgres");
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const current = await requireCertificate(client, id);
    if (!current) {
      await client.query("ROLLBACK");
      throw new Error("NOT_FOUND");
    }
    if (String(current.updated_at) !== expectedUpdatedAt) {
      await client.query("ROLLBACK");
      throw new CertificateStaleWriteError();
    }
    await client.query(`
      UPDATE portfolio_certificates
      SET label = $2, certificate_type = $3, image_asset_id = $4::uuid, sort_order = $5, updated_at = now()
      WHERE id = $1::uuid
    `, [id, input.label, input.certificateType, input.imageAssetId, input.sortOrder]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    throw error;
  } finally {
    client.release();
  }
  const updated = await getAdminCertificateById(id);
  if (!updated) throw new Error("Updated certificate cannot be read.");
  return updated;
}

async function verifyImageForPublish(asset: Record<string, unknown> | null, altText: unknown) {
  if (!asset) throw new CertificateMediaRuleError("CERTIFICATE_IMAGE_MISSING");
  const mime = String(asset.mime_type ?? "");
  if (!allowedMimeTypes.has(mime)) throw new CertificateMediaRuleError("CERTIFICATE_IMAGE_MIME_UNSUPPORTED");
  const byteSize = Number(asset.byte_size ?? 0);
  const width = asset.asset_width === null || asset.asset_width === undefined ? null : Number(asset.asset_width);
  const height = asset.asset_height === null || asset.asset_height === undefined ? null : Number(asset.asset_height);
  if (byteSize <= 0 || width === null || height === null) {
    throw new CertificateMediaRuleError("CERTIFICATE_IMAGE_METADATA_INCOMPLETE");
  }
  if (typeof altText !== "string" || !altText.trim()) {
    throw new CertificateMediaRuleError("CERTIFICATE_IMAGE_ALT_REQUIRED");
  }
}

export async function publishAdminCertificate(id: string): Promise<AdminCertificate> {
  const { getPostgresPool } = await import("@/lib/postgres");
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const current = await requireCertificate(client, id);
    if (!current) {
      await client.query("ROLLBACK");
      throw new Error("NOT_FOUND");
    }
    if (current.status !== "published") {
      await verifyImageForPublish(current, current.alt_text);
      await client.query(`
        UPDATE portfolio_certificates
        SET status = 'published', published_at = now(), updated_at = now()
        WHERE id = $1::uuid
      `, [id]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    throw error;
  } finally {
    client.release();
  }
  const published = await getAdminCertificateById(id);
  if (!published) throw new Error("Published certificate cannot be read.");
  return published;
}

export async function unpublishAdminCertificate(id: string): Promise<AdminCertificate> {
  const { getPostgresPool } = await import("@/lib/postgres");
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const current = await requireCertificate(client, id);
    if (!current) {
      await client.query("ROLLBACK");
      throw new Error("NOT_FOUND");
    }
    if (current.status === "published") {
      await client.query(`
        UPDATE portfolio_certificates
        SET status = 'draft', published_at = NULL, updated_at = now()
        WHERE id = $1::uuid
      `, [id]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    throw error;
  } finally {
    client.release();
  }
  const unpublished = await getAdminCertificateById(id);
  if (!unpublished) throw new Error("Unpublished certificate cannot be read.");
  return unpublished;
}

export async function archiveAdminCertificate(id: string): Promise<AdminCertificate | null> {
  const { getPostgresPool } = await import("@/lib/postgres");
  const client = await getPostgresPool().connect();
  let archived: AdminCertificate | null = null;
  try {
    await client.query("BEGIN");
    const current = await requireCertificate(client, id);
    if (!current) {
      await client.query("ROLLBACK");
      return null;
    }
    if (current.status !== "archived") {
      await client.query(`
        UPDATE portfolio_certificates
        SET status = 'archived', published_at = NULL, updated_at = now()
        WHERE id = $1::uuid
      `, [id]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    throw error;
  } finally {
    client.release();
  }
  archived = await getAdminCertificateById(id);
  return archived;
}
