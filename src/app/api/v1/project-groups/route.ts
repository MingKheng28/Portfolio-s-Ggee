import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getPublicProjectGroups } from "@/features/projects/data/public-projects";
import { safeDatabaseError } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const locale = search.get("locale") ?? "vi";
  const type = search.get("type");
  if ((locale !== "vi" && locale !== "en") || (type !== null && type !== "project" && type !== "product")) {
    return NextResponse.json({
      error: { code: "VALIDATION_ERROR", message: "locale hoặc type không hợp lệ.", requestId: randomUUID() }
    }, { status: 400 });
  }

  try {
    const groups = await getPublicProjectGroups(locale, type ?? undefined);
    return NextResponse.json({ data: groups, locale }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" }
    });
  } catch (error) {
    const safe = safeDatabaseError(error);
    return NextResponse.json({
      error: { code: safe.code, message: safe.message, requestId: randomUUID() }
    }, { status: safe.status, headers: { "Cache-Control": "no-store" } });
  }
}
