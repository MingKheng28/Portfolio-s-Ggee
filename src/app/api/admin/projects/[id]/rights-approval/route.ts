import { NextResponse } from "next/server";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";
import { getAdminProjectById } from "@/features/projects/data/admin-projects";
import { postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApiUser } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, { params }: RouteContext) {
  const principal = await requireAdminApiUser(request);
  if (principal instanceof Response) return principal;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return apiFailureResponse("INVALID_BODY", "Nội dung gửi lên phải là object JSON.", 400);
  }
  const body = parsed.value as Record<string, unknown>;
  const fields: Record<string, string[]> = {};
  Object.keys(body).forEach((key) => { if (key !== "status" && key !== "note") fields[key] = ["Trường không được hỗ trợ."]; });
  if (body.status !== "approved" && body.status !== "unverified") fields.status = ["Trạng thái quyền phải là approved hoặc unverified."];
  if (body.note !== undefined && body.note !== null && (typeof body.note !== "string" || body.note.length > 2000)) {
    fields.note = ["Ghi chú tối đa 2.000 ký tự."];
  }
  if (Object.keys(fields).length) return validationResponse(fields);

  try {
    const current = await getAdminProjectById(id);
    if (!current) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    const result = await postgresRpc("portfolio_admin_approve_artwork_rights_with_actor", {
      p_project_id: id,
      p_status: body.status,
      p_note: typeof body.note === "string" ? body.note.trim() : null,
      p_admin_user_id: null,
      p_admin_label: principal.username
    });
    revalidatePortfolioProjects(current.slug);
    return NextResponse.json({ data: result.data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
