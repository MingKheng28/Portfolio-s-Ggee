import { NextResponse } from "next/server";
import { postgresQuery, postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { validateExpectedUpdatedAt } from "@/features/projects/server/project-validation";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const locales = new Set(["vi", "en"]);

export async function PUT(request: Request, { params }: Context) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuid.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy dự án.", 404);
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return apiFailureResponse("INVALID_BODY", "Nội dung phải là object JSON.", 400);
  const body = parsed.value as Record<string, unknown>;
  const fields: Record<string, string[]> = {};
  for (const key of Object.keys(body)) if (!["expectedUpdatedAt", "coverAssetId", "items"].includes(key)) fields[key] = ["Trường không được hỗ trợ."];
  const expected = body.expectedUpdatedAt ?? request.headers.get("if-match")?.replace(/^W\//, "").replace(/^"|"$/g, "");
  if (!validateExpectedUpdatedAt(expected)) fields.expectedUpdatedAt = ["Cần expectedUpdatedAt hợp lệ."];
  if (!Array.isArray(body.items) || body.items.length > 40) fields.items = ["Gallery phải là danh sách tối đa 40 ảnh."];
  const items = Array.isArray(body.items) ? body.items : [];
  const ids = new Set<string>();
  for (const [index, raw] of items.entries()) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) { fields[`items.${index}`] = ["Mỗi ảnh phải là object."]; continue; }
    const item = raw as Record<string, unknown>;
    if (Object.keys(item).some((key) => !["assetId", "sortOrder", "translations"].includes(key))) fields[`items.${index}`] = ["Có trường không được hỗ trợ."];
    if (typeof item.assetId !== "string" || !uuid.test(item.assetId)) fields[`items.${index}.assetId`] = ["assetId không hợp lệ."];
    else if (ids.has(item.assetId)) fields[`items.${index}.assetId`] = ["Không thể thêm cùng một ảnh nhiều lần."];
    else ids.add(item.assetId);
    if (!Number.isInteger(item.sortOrder) || Number(item.sortOrder) < 0 || Number(item.sortOrder) > 1_000_000) fields[`items.${index}.sortOrder`] = ["sortOrder phải là số nguyên không âm."];
    if (item.translations !== undefined) {
      if (!item.translations || typeof item.translations !== "object" || Array.isArray(item.translations)) fields[`items.${index}.translations`] = ["translations phải là object."];
      else for (const [locale, translation] of Object.entries(item.translations as Record<string, unknown>)) {
        if (!locales.has(locale) || !translation || typeof translation !== "object" || Array.isArray(translation)) fields[`items.${index}.translations.${locale}`] = ["Bản dịch không hợp lệ."];
        else {
          const caption = (translation as Record<string, unknown>).caption;
          if (caption !== null && caption !== undefined && (typeof caption !== "string" || caption.length > 1000)) fields[`items.${index}.translations.${locale}.caption`] = ["Caption phải là văn bản tối đa 1.000 ký tự."];
        }
      }
    }
  }
  if (!Object.hasOwn(body, "coverAssetId")) fields.coverAssetId = ["Cần chỉ định coverAssetId hoặc null."];
  const coverAssetId = body.coverAssetId === null ? null : body.coverAssetId;
  if (coverAssetId !== null && (typeof coverAssetId !== "string" || !uuid.test(coverAssetId))) fields.coverAssetId = ["coverAssetId không hợp lệ."];
  if (typeof coverAssetId === "string" && !ids.has(coverAssetId)) fields.coverAssetId = ["Ảnh bìa phải nằm trong gallery được gửi lên."];
  if (Object.keys(fields).length) return validationResponse(fields);

  try {
    const projectResult = await postgresQuery<{ id: string; slug: string }>("SELECT id, slug FROM projects WHERE id = $1::uuid", [id]);
    const project = projectResult.rows[0];
    if (!project) return apiFailureResponse("NOT_FOUND", "Không tìm thấy dự án.", 404);
    if (ids.size) {
      const media = await postgresQuery<{ id: string; mime_type: string }>("SELECT id, mime_type FROM media_assets WHERE id = ANY($1::uuid[])", [[...ids]]);
      if (media.rows.length !== ids.size) return validationResponse({ items: ["Một hoặc nhiều ảnh chưa hoàn tất upload."] });
      if (media.rows.some((row) => !["image/jpeg", "image/png", "image/webp"].includes(row.mime_type))) return validationResponse({ items: ["Gallery chỉ nhận JPEG, PNG hoặc WebP."] });
    }
    await postgresRpc("portfolio_admin_replace_project_media", {
      p_project_id: id,
      p_items: items,
      p_cover_asset_id: coverAssetId,
      p_expected_updated_at: expected
    });
    revalidatePortfolioProjects(project.slug);
    const updated = await postgresQuery<{ updated_at: string }>("SELECT updated_at FROM projects WHERE id = $1::uuid", [id]);
    return NextResponse.json({ data: { projectId: id, coverAssetId, items, updatedAt: updated.rows[0]?.updated_at ?? null } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return apiErrorResponse(error); }
}
