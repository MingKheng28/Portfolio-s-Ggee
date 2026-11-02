import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { safeDatabaseError, supabaseRest } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy dự án." } }, { status: 404 });
  }

  try {
    const current = await supabaseRest<Array<{ id: string; title: string; slug: string; summary: string }>>(
      `projects?select=id,title,slug,summary&id=eq.${encodeURIComponent(id)}`
    );
    const project = Array.isArray(current.data) ? current.data[0] : null;
    if (!project) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy dự án." } }, { status: 404 });

    if (!project.title?.trim() || !project.summary?.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug)) {
      return NextResponse.json({
        error: { code: "VALIDATION_ERROR", message: "Dự án cần có tiêu đề, slug hợp lệ và phần tóm tắt trước khi xuất bản." }
      }, { status: 400 });
    }

    const result = await supabaseRest<Array<Record<string, unknown>>>(`projects?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { status: "published", published_at: new Date().toISOString() },
      prefer: "return=representation"
    });
    return NextResponse.json({ data: Array.isArray(result.data) ? result.data[0] ?? null : null });
  } catch (error) {
    const result = safeDatabaseError(error);
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
  }
}
