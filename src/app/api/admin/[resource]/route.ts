import { NextResponse } from "next/server";
import { filterResourcePayload, getAdminResource } from "@/lib/admin-resources";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { postgresQuery, safeDatabaseError } from "@/lib/postgres";
import { revalidateResourceHomeImpact } from "@/features/home/server/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ resource: string }> };

function failure(error: unknown) {
  const result = safeDatabaseError(error);
  return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
}

function identifier(value: string) {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error("Invalid database identifier.");
  return `"${value}"`;
}

function orderBy(value: string) {
  return value.split(",").map((part) => {
    const [column, direction] = part.split(".");
    if (!column || !["asc", "desc"].includes(direction ?? "")) throw new Error("Invalid ordering configuration.");
    return `${identifier(column)} ${direction.toUpperCase()}`;
  }).join(", ");
}

export async function GET(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { resource: key } = await params;
  const resource = getAdminResource(key);
  if (!resource) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy tài nguyên." } }, { status: 404 });

  try {
    const table = identifier(resource.table);
    const where = resource.singleton ? "WHERE id = 1" : "";
    const result = await postgresQuery<Record<string, unknown>>(`SELECT * FROM ${table} ${where} ORDER BY ${orderBy(resource.order)}`);
    const rows = result.rows;
    let projectGroupsSupported = false;
    if (resource.table === "projects") {
      const feature = await postgresQuery<{ supported: boolean }>(`SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'projects' AND column_name = 'group_id'
      ) AS supported`);
      projectGroupsSupported = feature.rows[0]?.supported === true;
    }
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
  const denied = await requireAdminApi(request);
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
      const current = await postgresQuery<Record<string, unknown>>(`SELECT id FROM ${identifier(resource.table)} WHERE id = 1 LIMIT 1`);
      if (current.rows.length > 0) {
        return NextResponse.json({ error: { code: "ALREADY_EXISTS", message: "Thông tin này đã tồn tại. Hãy cập nhật bản ghi hiện có." } }, { status: 409 });
      }
      payload = { id: 1, ...payload };
    }

    const entries = Object.entries(payload);
    const columns = entries.map(([column]) => identifier(column));
    const placeholders = entries.map((_, index) => `$${index + 1}`).join(", ");
    const result = await postgresQuery<Record<string, unknown>>(
      `INSERT INTO ${identifier(resource.table)} (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`,
      entries.map(([, value]) => value)
    );
    revalidateResourceHomeImpact(key);
    return NextResponse.json({ data: result.rows[0] ?? null }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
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
    const entries = Object.entries(parsed.payload);
    if (!entries.length) return NextResponse.json({ error: { code: "EMPTY_PATCH", message: "Cần có ít nhất một trường để cập nhật." } }, { status: 400 });
    const assignments = entries.map(([column], index) => `${identifier(column)} = $${index + 1}`);
    const result = await postgresQuery<Record<string, unknown>>(
      `UPDATE ${identifier(resource.table)} SET ${assignments.join(", ")}, updated_at = now() WHERE id = 1 RETURNING *`,
      entries.map(([, value]) => value)
    );
    const row = result.rows[0] ?? null;
    if (!row) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Chưa có dữ liệu để cập nhật." } }, { status: 404 });
    revalidateResourceHomeImpact(key);
    return NextResponse.json({ data: row });
  } catch (error) {
    return failure(error);
  }
}
