import { NextResponse } from "next/server";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";
import { adminProjectToWrite, getAdminProjectById } from "@/features/projects/data/admin-projects";
import { mergeProjectPatch, validateExpectedUpdatedAt, validateProjectWrite } from "@/features/projects/server/project-validation";
import { postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function badRequest(message: string) {
  return apiFailureResponse("VALIDATION_ERROR", message, 400);
}

export async function GET(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  try {
    const project = await getAdminProjectById(id);
    if (!project) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    return NextResponse.json({ data: project }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  const parsed = await readJsonBody(request);
  if ("error" in parsed) return badRequest(parsed.error ?? "Nội dung gửi lên không hợp lệ.");
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return badRequest("Nội dung gửi lên phải là object JSON.");
  const body = parsed.value as Record<string, unknown>;
  const expectedUpdatedAt = body.expectedUpdatedAt ?? request.headers.get("if-match")?.replace(/^W\//, "").replace(/^"|"$/g, "");
  if (!validateExpectedUpdatedAt(expectedUpdatedAt)) return badRequest("Cần gửi expectedUpdatedAt hợp lệ để tránh ghi đè thay đổi mới.");

  const partialValidation = validateProjectWrite(body, { partial: true });
  if (partialValidation.fields || !partialValidation.value) return validationResponse(partialValidation.fields ?? {});

  try {
    const current = await getAdminProjectById(id);
    if (!current) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    const patch = partialValidation.value as Record<string, unknown>;
    const merged = mergeProjectPatch(adminProjectToWrite(current), patch);
    const fullValidation = validateProjectWrite(merged);
    if (fullValidation.fields || !fullValidation.value) return validationResponse(fullValidation.fields ?? {});
    const payload = fullValidation.value as Record<string, unknown>;
    if (current.status === "published" && payload.itemType !== current.itemType) {
      return validationResponse({ itemType: ["Unpublish mục trước khi đổi giữa project và product."] });
    }

    const result = await postgresRpc<{ id?: string }>("portfolio_admin_save_project", {
      p_project: payload,
      p_project_id: id,
      p_expected_updated_at: expectedUpdatedAt
    });
    if (!result.data?.id) throw new Error("Project save returned no ID.");
    const updated = await getAdminProjectById(id);
    if (!updated) throw new Error("Updated project cannot be read.");
    revalidatePortfolioProjects(updated.slug);
    return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  try {
    const current = await getAdminProjectById(id);
    if (!current) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    await postgresRpc("portfolio_admin_archive_project", { p_project_id: id });
    revalidatePortfolioProjects(current.slug);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
