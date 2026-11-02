import { NextResponse } from "next/server";
import { revalidatePortfolioProjects } from "@/features/projects/server/revalidate";
import { getAdminProjectById } from "@/features/projects/data/admin-projects";
import { postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse } from "@/lib/api-response";
import { requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  try {
    const current = await getAdminProjectById(id);
    if (!current) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    const result = await postgresRpc("portfolio_admin_unpublish_project", { p_project_id: id });
    revalidatePortfolioProjects(current.slug);
    return NextResponse.json({ data: result.data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
