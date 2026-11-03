import { NextResponse } from "next/server";
import { postgresQuery, postgresRpc } from "@/lib/postgres";
import { supabaseStorageFetch } from "@/lib/supabase-rest";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";
import { revalidateCertificates } from "@/features/certificates/server/revalidate";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };
type AssetRow = { id: string; storage_key: string; mime_type: string; byte_size: number; width: number | null; height: number | null; alt_text: string | null };
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const bucketName = () => "portfolio-private";
const encodeStoragePath = (key: string) => key.split("/").map(encodeURIComponent).join("/");
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function loadAsset(id: string) {
  const result = await postgresQuery<AssetRow>(
    "SELECT id, storage_key, mime_type, byte_size, width, height, alt_text FROM media_assets WHERE id = $1::uuid LIMIT 1", [id]
  );
  return result.rows[0] ?? null;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy media.", 404);

  try {
    const asset = await loadAsset(id);
    if (!asset || !allowedMimeTypes.has(asset.mime_type) || asset.byte_size <= 0 || asset.byte_size > 15 * 1024 * 1024) {
      return apiFailureResponse("NOT_FOUND", "Không tìm thấy media.", 404);
    }
    const storage = await supabaseStorageFetch(
      `object/authenticated/${encodeURIComponent(bucketName())}/${encodeStoragePath(asset.storage_key)}`
    );
    if (!storage.ok || !storage.body) return apiFailureResponse("MEDIA_NOT_FOUND", "Không thể tải media.", 404);
    return new Response(storage.body, {
      headers: {
        "Content-Type": asset.mime_type,
        "Content-Length": String(asset.byte_size),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy media.", 404);
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return apiFailureResponse("INVALID_BODY", "Nội dung phải là object JSON.", 400);
  const body = parsed.value as Record<string, unknown>;
  if (Object.keys(body).some((key) => key !== "translations") || !body.translations || typeof body.translations !== "object" || Array.isArray(body.translations)) {
    return validationResponse({ translations: ["Chỉ cập nhật bản dịch alt text."] });
  }

  try {
    const asset = await loadAsset(id);
    if (!asset) return apiFailureResponse("NOT_FOUND", "Không tìm thấy media.", 404);
    const existingResult = await postgresQuery<{ locale: string; alt_text: string }>(
      "SELECT locale, alt_text FROM media_asset_translations WHERE asset_id = $1::uuid", [id]
    );
    const existing = Object.fromEntries(existingResult.rows.map((row) => [row.locale, row.alt_text]));
    if (!existing.vi && asset.alt_text) existing.vi = asset.alt_text;
    const incoming = body.translations as Record<string, unknown>;
    const fields: Record<string, string[]> = {};
    for (const locale of Object.keys(incoming)) {
      if (locale !== "vi" && locale !== "en") fields[`translations.${locale}`] = ["Locale chỉ nhận vi hoặc en."];
      const translation = incoming[locale];
      if (translation === null && locale === "en") { delete existing.en; continue; }
      if (!translation || typeof translation !== "object" || Array.isArray(translation)) {
        fields[`translations.${locale}`] = ["Bản dịch cần có altText."];
        continue;
      }
      const altText = (translation as Record<string, unknown>).altText;
      if (Object.keys(translation as Record<string, unknown>).some((key) => key !== "altText")) fields[`translations.${locale}`] = ["Chỉ nhận altText."];
      if (typeof altText !== "string" || !altText.trim() || altText.length > 300) fields[`translations.${locale}.altText`] = ["Alt text là bắt buộc, tối đa 300 ký tự."];
      else existing[locale] = altText.trim();
    }
    if (!Object.hasOwn(incoming, "vi") && !existing.vi) fields["translations.vi"] = ["Alt text tiếng Việt là bắt buộc."];
    if (Object.keys(fields).length) return validationResponse(fields);

    const translations = { vi: { altText: existing.vi }, en: existing.en ? { altText: existing.en } : null };
    const references = await postgresQuery<{ slug: string }>(`
      SELECT DISTINCT p.slug FROM projects p
      WHERE p.cover_asset_id = $1::uuid OR EXISTS (
        SELECT 1 FROM project_media pm WHERE pm.project_id = p.id AND pm.asset_id = $1::uuid
      )
    `, [id]);
    await postgresRpc("portfolio_admin_update_media_alt", { p_asset_id: id, p_translations: translations });
    references.rows.forEach((row) => revalidatePortfolioProjects(row.slug));
    revalidateCertificates();
    return NextResponse.json({ data: { assetId: id, translations } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy media.", 404);

  try {
    const { getPostgresPool } = await import("@/lib/postgres");
    const client = await getPostgresPool().connect();
    let asset: AssetRow | undefined;
    try {
      await client.query("BEGIN");
      const assetResult = await client.query<AssetRow>("SELECT id, storage_key, mime_type, byte_size, width, height, alt_text FROM media_assets WHERE id = $1::uuid FOR UPDATE", [id]);
      asset = assetResult.rows[0];
      if (!asset) { await client.query("ROLLBACK"); return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } }); }
      const usage = await client.query<{ in_use: boolean }>(`SELECT
        EXISTS (SELECT 1 FROM projects WHERE cover_asset_id = $1::uuid)
        OR EXISTS (SELECT 1 FROM project_media WHERE asset_id = $1::uuid)
        OR EXISTS (SELECT 1 FROM portfolio_profile WHERE portrait_asset_id = $1::uuid OR resume_asset_id = $1::uuid)
        OR EXISTS (SELECT 1 FROM site_settings WHERE hero_image_asset_id = $1::uuid)
        OR EXISTS (SELECT 1 FROM portfolio_lanyard WHERE portrait_asset_id = $1::uuid OR logo_asset_id = $1::uuid)
        OR EXISTS (SELECT 1 FROM portfolio_certificates WHERE image_asset_id = $1::uuid) AS in_use`, [id]);
      if (usage.rows[0]?.in_use) {
        await client.query("ROLLBACK");
        return apiFailureResponse("MEDIA_IN_USE", "Ảnh còn được gắn với nội dung. Gỡ ảnh khỏi mọi mục trước khi xóa.", 409);
      }
      await client.query("DELETE FROM media_assets WHERE id = $1::uuid", [id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => null);
      throw error;
    } finally { client.release(); }
    if (asset) {
      const removed = await supabaseStorageFetch(
        `object/${encodeURIComponent(bucketName())}/${encodeStoragePath(asset.storage_key)}`,
        { method: "DELETE" }
      ).catch(() => null);
      if (!removed || (!removed.ok && removed.status !== 404)) console.error("Portfolio media cleanup pending", { assetId: id });
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
