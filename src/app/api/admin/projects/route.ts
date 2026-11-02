import { NextResponse } from "next/server";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";
import { listAdminProjects } from "@/features/projects/data/admin-projects";
import { postgresQuery, postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { validateProjectWrite } from "@/features/projects/server/project-validation";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function validateReferences(payload: Record<string, unknown>) {
  const fields: Record<string, string[]> = {};
  const groupId = payload.groupId;
  const coverAssetId = payload.coverAssetId;
  const skills = Array.isArray(payload.skills) ? payload.skills as string[] : [];

  if (typeof groupId === "string") {
    const result = await postgresQuery<{ id: string }>("SELECT id FROM project_groups WHERE id = $1::uuid LIMIT 1", [groupId]);
    if (!result.rows.length) fields.groupId = ["Nhóm dự án không tồn tại."];
  }
  if (typeof coverAssetId === "string") {
    const result = await postgresQuery<{ id: string; mime_type: string }>(
      "SELECT id, mime_type FROM media_assets WHERE id = $1::uuid LIMIT 1", [coverAssetId]
    );
    if (!result.rows.length) fields.coverAssetId = ["Ảnh bìa chưa được tải lên hoặc không còn tồn tại."];
    else if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(result.rows[0].mime_type)) {
      fields.coverAssetId = ["Định dạng ảnh bìa không được hỗ trợ."];
    }
  }
  if (skills.length) {
    const result = await postgresQuery<{ id: string }>("SELECT id FROM skills WHERE id = ANY($1::uuid[])", [skills]);
    if (result.rows.length !== skills.length) fields.skills = ["Một hoặc nhiều kỹ năng không tồn tại."];
  }
  return fields;
}

function badRequest(message: string) {
  return apiFailureResponse("VALIDATION_ERROR", message, 400);
}

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const search = new URL(request.url).searchParams;
  const itemType = search.get("type");
  const status = search.get("status");
  const featured = search.get("featured");
  const limitValue = search.get("limit");
  const limit = limitValue === null ? 24 : Number(limitValue);
  const group = search.get("group")?.trim() || undefined;
  const query = search.get("q")?.trim() || undefined;

  if (itemType && itemType !== "project" && itemType !== "product") return badRequest("type chỉ nhận project hoặc product.");
  if (status && status !== "draft" && status !== "published" && status !== "archived") return badRequest("status không hợp lệ.");
  if (featured !== null && featured !== "true" && featured !== "false") return badRequest("featured chỉ nhận true hoặc false.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 48) return badRequest("limit phải nằm trong khoảng 1–48.");
  if (group && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group)) return badRequest("group phải là slug hợp lệ.");
  if (query && query.length > 120) return badRequest("q không được dài quá 120 ký tự.");
  if (search.get("sort") && search.get("sort") !== "updatedAt") return badRequest("sort hiện chỉ hỗ trợ updatedAt.");

  try {
    const result = await listAdminProjects({
      itemType: itemType as "project" | "product" | undefined,
      status: status as "draft" | "published" | "archived" | undefined,
      group,
      query,
      featured: featured === null ? undefined : featured === "true",
      limit,
      cursor: search.get("cursor")
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return badRequest(parsed.error ?? "Nội dung gửi lên không hợp lệ.");

  const validation = validateProjectWrite(parsed.value);
  if (validation.fields || !validation.value) return validationResponse(validation.fields ?? {});
  const payload = validation.value as Record<string, unknown>;

  try {
    const referenceErrors = await validateReferences(payload);
    if (Object.keys(referenceErrors).length) return validationResponse(referenceErrors);
    const result = await postgresRpc<{ id?: string }>("portfolio_admin_save_project", {
      p_project: payload,
      p_project_id: null,
      p_expected_updated_at: null
    });
    const id = result.data?.id;
    if (!id || !uuidPattern.test(id)) throw new Error("Project save returned no ID.");
    const created = await import("@/features/projects/data/admin-projects").then(({ getAdminProjectById }) => getAdminProjectById(id));
    if (!created) throw new Error("Created project cannot be read.");
    revalidatePortfolioProjects(created.slug);
    return NextResponse.json({ data: created }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
