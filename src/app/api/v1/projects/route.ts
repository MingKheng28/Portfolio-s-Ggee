import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { InvalidProjectCursorError, getPublicProjectList } from "@/features/projects/data/public-projects";
import { safeDatabaseError } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

function badRequest(message: string) {
  return NextResponse.json({
    error: { code: "VALIDATION_ERROR", message, requestId: randomUUID() }
  }, { status: 400, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const localeValue = search.get("locale") ?? "vi";
  const typeValue = search.get("type");
  const featuredValue = search.get("featured");
  const query = search.get("q")?.trim() ?? "";
  const group = search.get("group")?.trim() ?? "";
  const limitValue = search.get("limit");
  const rawLimit = limitValue === null ? 12 : Number(limitValue);

  if (localeValue !== "vi" && localeValue !== "en") return badRequest("locale chỉ nhận vi hoặc en.");
  if (typeValue && typeValue !== "project" && typeValue !== "product") return badRequest("type chỉ nhận project hoặc product.");
  if (featuredValue !== null && featuredValue !== "true" && featuredValue !== "false") return badRequest("featured chỉ nhận true hoặc false.");
  if (group && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group)) return badRequest("group phải là slug hợp lệ.");
  if (query.length > 120) return badRequest("q không được dài quá 120 ký tự.");
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 48) return badRequest("limit phải nằm trong khoảng 1–48.");

  try {
    const result = await getPublicProjectList({
      locale: localeValue,
      itemType: typeValue as "project" | "product" | undefined,
      group: group || undefined,
      query: query || undefined,
      featured: featuredValue === null ? undefined : featuredValue === "true",
      limit: rawLimit,
      cursor: search.get("cursor")
    });
    return NextResponse.json({
      data: result.data,
      locale: result.locale,
      pagination: result.pagination
    }, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "Vary": "Accept-Language"
      }
    });
  } catch (error) {
    if (error instanceof InvalidProjectCursorError) return badRequest("cursor không hợp lệ hoặc đã hết hạn.");
    const safe = safeDatabaseError(error);
    return NextResponse.json({
      error: { code: safe.code, message: safe.message, requestId: randomUUID() }
    }, { status: safe.status, headers: { "Cache-Control": "no-store" } });
  }
}
