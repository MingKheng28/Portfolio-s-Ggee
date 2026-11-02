import "server-only";

import { Pool, type QueryResultRow } from "pg";

type PoolGlobal = typeof globalThis & { portfolioPostgresPool?: Pool };
const poolGlobal = globalThis as PoolGlobal;

export class PostgresConfigurationError extends Error {
  constructor() {
    super("Missing PostgreSQL setting: DATABASE_URL");
    this.name = "PostgresConfigurationError";
  }
}

export function getDatabaseStatus() {
  return { configured: Boolean(process.env.DATABASE_URL) };
}

export function getPostgresPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new PostgresConfigurationError();

  if (!poolGlobal.portfolioPostgresPool) {
    const pooledUrl = new URL(connectionString);
    if (!pooledUrl.searchParams.has("sslmode")) pooledUrl.searchParams.set("sslmode", "require");
    pooledUrl.searchParams.set("uselibpqcompat", "true");
    poolGlobal.portfolioPostgresPool = new Pool({
      connectionString: pooledUrl.toString(),
      // Supabase shared transaction pooler: keep one application-side connection per warm instance.
      max: 1,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      query_timeout: 10_000
    });
  }
  return poolGlobal.portfolioPostgresPool;
}

export async function postgresQuery<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  return getPostgresPool().query<T>(text, values);
}

const rpcFunctions: Record<string, { types: string[]; parameters: string[] }> = {
  portfolio_public_project_groups: { types: ["text", "text"], parameters: ["p_locale", "p_item_type"] },
  portfolio_public_projects: {
    types: ["text", "text", "text", "text", "boolean", "integer", "jsonb"],
    parameters: ["p_locale", "p_item_type", "p_group_slug", "p_query", "p_featured", "p_limit", "p_after"]
  },
  portfolio_public_project_detail: { types: ["text", "text"], parameters: ["p_slug", "p_locale"] },
  portfolio_admin_save_project: {
    types: ["jsonb", "uuid", "timestamptz"],
    parameters: ["p_project", "p_project_id", "p_expected_updated_at"]
  },
  portfolio_admin_replace_project_media: {
    types: ["uuid", "jsonb", "uuid", "timestamptz"],
    parameters: ["p_project_id", "p_items", "p_cover_asset_id", "p_expected_updated_at"]
  },
  portfolio_admin_save_group: {
    types: ["jsonb", "uuid", "timestamptz"],
    parameters: ["p_group", "p_group_id", "p_expected_updated_at"]
  },
  portfolio_admin_delete_group: { types: ["uuid"], parameters: ["p_group_id"] },
  portfolio_admin_approve_artwork_rights_with_actor: {
    types: ["uuid", "text", "text", "uuid", "text"],
    parameters: ["p_project_id", "p_status", "p_note", "p_admin_user_id", "p_admin_label"]
  },
  portfolio_admin_publish_project: { types: ["uuid"], parameters: ["p_project_id"] },
  portfolio_admin_unpublish_project: { types: ["uuid"], parameters: ["p_project_id"] },
  portfolio_admin_archive_project: { types: ["uuid"], parameters: ["p_project_id"] },
  portfolio_admin_complete_upload: {
    types: ["uuid", "text", "bigint", "integer", "integer", "text"],
    parameters: ["p_upload_id", "p_mime_type", "p_byte_size", "p_width", "p_height", "p_sha256"]
  },
  portfolio_admin_update_media_alt: { types: ["uuid", "jsonb"], parameters: ["p_asset_id", "p_translations"] }
};

export async function postgresRpc<T>(name: string, body: Record<string, unknown>) {
  const definition = rpcFunctions[name];
  if (!definition) throw new Error("Unsupported PostgreSQL function.");
  const placeholders = definition.types.map((type, index) => `$${index + 1}::${type}`).join(", ");
  const values = definition.parameters.map((parameter) => body[parameter] ?? null);
  const result = await postgresQuery<{ data: T }>(`SELECT public.${name}(${placeholders}) AS data`, values);
  return { data: result.rows[0]?.data ?? null };
}

export function safeDatabaseError(error: unknown) {
  if (error instanceof PostgresConfigurationError) {
    return { status: 503, code: "DATABASE_NOT_CONFIGURED", message: "Cần cấu hình DATABASE_URL bằng chuỗi PostgreSQL pooled." };
  }

  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  if (code === "23505") return { status: 409, code: "CONFLICT", message: "Dữ liệu bị trùng hoặc xung đột với một mục khác." };
  if (["23502", "23514", "22023", "22P02"].includes(code)) {
    return { status: 400, code: "INVALID_DATA", message: "Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường bắt buộc." };
  }
  if (["42P01", "42703", "42883"].includes(code)) {
    return { status: 503, code: "SCHEMA_NOT_READY", message: "Bảng, trường hoặc hàm cần thiết chưa được tạo. Hãy kiểm tra các migration của database." };
  }
  if (["40001", "40P01"].includes(code)) return { status: 409, code: "CONCURRENT_UPDATE", message: "Dữ liệu vừa được thay đổi. Hãy tải lại rồi thử lại." };
  return { status: 502, code: "DATABASE_REQUEST_FAILED", message: "Không thể hoàn tất yêu cầu với PostgreSQL." };
}
