import { NextResponse } from "next/server";
import { filterResourcePayload, getAdminResource } from "@/lib/admin-resources";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { safeDatabaseError, supabaseRest } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ resource: string }> };

function failure(error: unknown) {
  const result = safeDatabaseError(error);
  return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
}

export async function GET(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { resource: key } = await params;
  const resource = getAdminResource(key);
  if (!resource) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });

  try {
    const singletonFilter = resource.singleton ? "&id=eq.1" : "";
    const [result, projectGroupsSupported] = await Promise.all([
      supabaseRest<Record<string, unknown>[]>(`${resource.table}?select=*&order=${resource.order}${singletonFilter}`),
      resource.table === "projects"
        ? supabaseRest("projects?select=group_id,item_type&limit=0").then(() => true).catch(() => false)
        : Promise.resolve(false)
    ]);
    const rows = result.data ?? [];
    return NextResponse.json({
      data: resource.singleton ? rows[0] ?? null : rows,
      features: { projectGroups: projectGroupsSupported }
    }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { resource: key } = await params;
  const resource = getAdminResource(key);
  if (!resource) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });
  if (resource.readOnly) return NextResponse.json({ error: { code: "READ_ONLY", message: "Tài nguyên này chỉ cho phép xem." } }, { status: 405 });

  const body = await readJsonBody(request);
  if ("error" in body) return NextResponse.json({ error: { code: "INVALID_JSON", message: body.error } }, { status: 400 });
  const parsed = filterResourcePayload(resource, body.value, true);
  if ("error" in parsed) return NextResponse.json({ error: { code: "INVALID_DATA", message: parsed.error } }, { status: 400 });

  try {
    let payload = { ...resource.createDefaults, ...parsed.payload };
    if (resource.table === "projects") payload = { ...payload, status: "draft" };

    if (resource.singleton) {
      const current = await supabaseRest<Record<string, unknown>[]>(`${resource.table}?select=id&id=eq.1`);
      if (Array.isArray(current.data) && current.data.length > 0) {
        return NextResponse.json({ error: { code: "ALREADY_EXISTS", message: "Thông tin này đã tồn tại. Hãy cập nhật bản ghi hiện có." } }, { status: 409 });
      }
      payload = { id: 1, ...payload };
    }

    const prefer = resource.singleton ? "resolution=merge-duplicates,return=representation" : "return=representation";
    const result = await supabaseRest<Record<string, unknown>[]>(resource.table, {
      method: "POST",
      body: payload,
      prefer
    });
    return NextResponse.json({ data: Array.isArray(result.data) ? result.data[0] ?? null : result.data }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { resource: key } = await params;
  const resource = getAdminResource(key);
  if (!resource) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });
  if (!resource.singleton) return NextResponse.json({ error: { code: "RECORD_ID_REQUIRED", message: "Hãy cập nhật từng bản ghi theo ID." } }, { status: 405 });
  if (resource.readOnly && resource.fields.length === 0) return NextResponse.json({ error: { code: "READ_ONLY", message: "Tài nguyên này chỉ cho phép xem." } }, { status: 405 });

  const body = await readJsonBody(request);
  if ("error" in body) return NextResponse.json({ error: { code: "INVALID_JSON", message: body.error } }, { status: 400 });
  const parsed = filterResourcePayload(resource, body.value, false);
  if ("error" in parsed) return NextResponse.json({ error: { code: "INVALID_DATA", message: parsed.error } }, { status: 400 });

  try {
    const filter = resource.singleton ? "id=eq.1" : "";
    const result = await supabaseRest<Record<string, unknown>[]>(`${resource.table}?${filter}`, {
      method: "PATCH",
      body: parsed.payload,
      prefer: "return=representation"
    });
    const row = Array.isArray(result.data) ? result.data[0] ?? null : result.data;
    if (!row) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Chưa có dữ liệu để cập nhật." } }, { status: 404 });
    return NextResponse.json({ data: row });
  } catch (error) {
    return failure(error);
  }
}
