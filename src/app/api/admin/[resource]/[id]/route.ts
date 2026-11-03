import { NextResponse } from "next/server";
import { getAdminResource } from "@/lib/admin-resources";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { filterResourcePayload } from "@/lib/admin-resources";
import { postgresQuery, safeDatabaseError } from "@/lib/postgres";
import { revalidateResourceHomeImpact } from "@/features/home/server/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ resource: string; id: string }> };

function failure(error: unknown) {
  const result = safeDatabaseError(error);
  return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
}

function validId(value: string, singleton = false) {
  return singleton ? value === "1" : /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function identifier(value: string) {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error("Invalid database identifier.");
  return `"${value}"`;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { resource: key, id } = await params;
  const resource = getAdminResource(key);
  if (!resource || !validId(id, resource.singleton)) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });

  try {
    const result = await postgresQuery<Record<string, unknown>>(
      `SELECT * FROM ${identifier(resource.table)} WHERE ${identifier(resource.primaryKey)} = $1 LIMIT 1`, [id]
    );
    const row = result.rows[0] ?? null;
    if (!row) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy bản ghi." } }, { status: 404 });
    return NextResponse.json({ data: row }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const { resource: key, id } = await params;
  const resource = getAdminResource(key);
  if (!resource || !validId(id, resource.singleton)) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });
  if (resource.readOnly && resource.fields.length === 0) return NextResponse.json({ error: { code: "READ_ONLY", message: "Tài nguyên này chỉ cho phép xem." } }, { status: 405 });

  const body = await readJsonBody(request);
  if ("error" in body) return NextResponse.json({ error: { code: "INVALID_JSON", message: body.error } }, { status: 400 });
  const parsed = filterResourcePayload(resource, body.value, false);
  if ("error" in parsed) return NextResponse.json({ error: { code: "INVALID_DATA", message: parsed.error } }, { status: 400 });

  try {
    if (resource.table === "projects" && parsed.payload.status === "published") {
      return NextResponse.json({ error: { code: "PUBLISH_REQUIRED", message: "Hãy dùng thao tác Xuất bản để kiểm tra dữ liệu trước." } }, { status: 400 });
    }
    const entries = Object.entries(parsed.payload);
    if (!entries.length) return NextResponse.json({ error: { code: "EMPTY_PATCH", message: "Cần có ít nhất một trường để cập nhật." } }, { status: 400 });
    const assignments = entries.map(([column], index) => `${identifier(column)} = $${index + 1}`);
    if (["portfolio_profile", "site_settings", "projects"].includes(resource.table)) assignments.push("updated_at = now()");
    const result = await postgresQuery<Record<string, unknown>>(
      `UPDATE ${identifier(resource.table)} SET ${assignments.join(", ")} WHERE ${identifier(resource.primaryKey)} = $${entries.length + 1} RETURNING *`,
      [...entries.map(([, value]) => value), id]
    );
    const row = result.rows[0] ?? null;
    if (!row) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy bản ghi." } }, { status: 404 });
    revalidateResourceHomeImpact(key);
    return NextResponse.json({ data: row });
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const { resource: key, id } = await params;
  const resource = getAdminResource(key);
  if (!resource || !validId(id, resource.singleton)) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });
  if (resource.singleton || resource.readOnly) return NextResponse.json({ error: { code: "READ_ONLY", message: "Tài nguyên này không thể xóa." } }, { status: 405 });

  try {
    await postgresQuery(`DELETE FROM ${identifier(resource.table)} WHERE ${identifier(resource.primaryKey)} = $1`, [id]);
    revalidateResourceHomeImpact(key);
    return new Response(null, { status: 204 });
  } catch (error) {
    return failure(error);
  }
}
