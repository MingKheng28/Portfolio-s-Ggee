import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getPublicProjectBySlug } from "@/features/projects/data/public-projects";
import { safeDatabaseError } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy dự án." } }, { status: 404 });
  }

  const localeValue = new URL(request.url).searchParams.get("locale") ?? "vi";
  if (localeValue !== "vi" && localeValue !== "en") {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "locale chỉ nhận vi hoặc en." } }, { status: 400 });
  }

  try {
    const project = await getPublicProjectBySlug(slug, localeValue);
    if (!project) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy dự án." } }, { status: 404 });
    }
    return NextResponse.json({ data: project }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" }
    });
  } catch (error) {
    const safe = safeDatabaseError(error);
    return NextResponse.json({
      error: { code: safe.code, message: safe.message, requestId: randomUUID() }
    }, { status: safe.status, headers: { "Cache-Control": "no-store" } });
  }
}
