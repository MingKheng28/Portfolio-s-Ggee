import { NextResponse } from "next/server";
import { listAdminProjectGroups } from "@/features/projects/data/admin-groups";
import { validateGroupWrite } from "@/features/projects/server/group-validation";
import { postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    return NextResponse.json({ data: await listAdminProjectGroups() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  const validation = validateGroupWrite(parsed.value);
  if (validation.fields || !validation.value) return validationResponse(validation.fields ?? {});
  try {
    const saved = await postgresRpc<{ id: string }>("portfolio_admin_save_group", {
      p_group: validation.value, p_group_id: null, p_expected_updated_at: null
    });
    const group = await import("@/features/projects/data/admin-groups").then(({ getAdminProjectGroup }) => getAdminProjectGroup(saved.data?.id ?? ""));
    if (!group) throw new Error("Group save returned no record.");
    revalidatePortfolioProjects();
    return NextResponse.json({ data: group }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
