import { NextResponse } from "next/server";
import { adminGroupToWrite, getAdminProjectGroup } from "@/features/projects/data/admin-groups";
import { mergeGroupPatch, validGroupUpdatedAt, validateGroupWrite } from "@/features/projects/server/group-validation";
import { postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function notFound() {
  return apiFailureResponse("NOT_FOUND", "Không tìm thấy nhóm dự án.", 404);
}

export async function GET(_request: Request, { params }: Context) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!uuid.test(id)) return notFound();
  try {
    const data = await getAdminProjectGroup(id);
    return data ? NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } }) : notFound();
  } catch (error) { return apiErrorResponse(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuid.test(id)) return notFound();
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return apiFailureResponse("INVALID_BODY", "Nội dung phải là object JSON.", 400);
  const body = parsed.value as Record<string, unknown>;
  const expected = body.expectedUpdatedAt ?? request.headers.get("if-match")?.replace(/^W\//, "").replace(/^"|"$/g, "");
  if (!validGroupUpdatedAt(expected)) return apiFailureResponse("VALIDATION_ERROR", "Cần expectedUpdatedAt hợp lệ.", 400);
  const checked = validateGroupWrite(body, true);
  if (checked.fields || !checked.value) return validationResponse(checked.fields ?? {});
  try {
    const current = await getAdminProjectGroup(id);
    if (!current) return notFound();
    const merged = mergeGroupPatch(adminGroupToWrite(current), checked.value as Record<string, unknown>);
    const valid = validateGroupWrite(merged);
    if (valid.fields || !valid.value) return validationResponse(valid.fields ?? {});
    await postgresRpc("portfolio_admin_save_group", {
      p_group: valid.value, p_group_id: id, p_expected_updated_at: expected
    });
    const data = await getAdminProjectGroup(id);
    revalidatePortfolioProjects();
    return data ? NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } }) : notFound();
  } catch (error) { return apiErrorResponse(error); }
}

export async function DELETE(request: Request, { params }: Context) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuid.test(id)) return notFound();
  try {
    await postgresRpc("portfolio_admin_delete_group", { p_group_id: id });
    revalidatePortfolioProjects();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return apiErrorResponse(error); }
}
