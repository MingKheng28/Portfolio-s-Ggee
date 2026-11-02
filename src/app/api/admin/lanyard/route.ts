import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { postgresQuery } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

type LanyardRow = {
  id: number;
  institution_name: string;
  card_label: string;
  holder_name: string;
  faculty_name: string;
  program_name: string;
  student_code: string;
  academic_year: string;
  portrait_asset_id: string | null;
  logo_asset_id: string | null;
  updated_at: string;
};

function responseData(row: LanyardRow | null) {
  if (!row) return null;
  return {
    institutionName: row.institution_name,
    cardLabel: row.card_label,
    holderName: row.holder_name,
    facultyName: row.faculty_name,
    programName: row.program_name,
    studentCode: row.student_code,
    academicYear: row.academic_year,
    portraitAssetId: row.portrait_asset_id,
    portraitUrl: row.portrait_asset_id ? `/api/admin/media/${encodeURIComponent(row.portrait_asset_id)}` : "",
    logoAssetId: row.logo_asset_id,
    logoUrl: row.logo_asset_id ? `/api/admin/media/${encodeURIComponent(row.logo_asset_id)}` : "",
    updatedAt: row.updated_at
  };
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const result = await postgresQuery<LanyardRow>("SELECT * FROM portfolio_lanyard WHERE id = 1 LIMIT 1");
    return NextResponse.json({ data: responseData(result.rows[0] ?? null) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return apiFailureResponse("INVALID_BODY", "Nội dung gửi lên phải là object.", 400);
  }

  const body = parsed.value as Record<string, unknown>;
  const allowed = new Set(["institutionName", "cardLabel", "holderName", "facultyName", "programName", "studentCode", "academicYear", "portraitAssetId", "logoAssetId"]);
  const fields: Record<string, string[]> = {};
  for (const key of Object.keys(body)) if (!allowed.has(key)) fields[key] = ["Trường không được hỗ trợ."];
  if (Object.keys(body).length === 0) fields.body = ["Cần có ít nhất một trường để cập nhật."];
  if (Object.keys(fields).length) return validationResponse(fields);

  const textFields = [
    ["institutionName", 120], ["cardLabel", 80], ["holderName", 120], ["facultyName", 120],
    ["programName", 120], ["studentCode", 40], ["academicYear", 30]
  ] as const;
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  try {
    const currentResult = await postgresQuery<LanyardRow>("SELECT * FROM portfolio_lanyard WHERE id = 1 LIMIT 1");
    const current = currentResult.rows[0] ?? null;
    const defaults: Record<string, string> = {
      institutionName: "VAN LANG UNIVERSITY", cardLabel: "STUDENT CARD", holderName: "", facultyName: "",
      programName: "", studentCode: "", academicYear: ""
    };
    const currentText: Record<string, string | undefined> = {
      institutionName: current?.institution_name, cardLabel: current?.card_label, holderName: current?.holder_name,
      facultyName: current?.faculty_name, programName: current?.program_name, studentCode: current?.student_code,
      academicYear: current?.academic_year
    };
    const values: Record<string, string> = {};
    for (const [key, max] of textFields) {
      if (!Object.hasOwn(body, key)) {
        values[key] = currentText[key] ?? defaults[key];
        continue;
      }
      const value = body[key];
      if (typeof value !== "string" || value.trim().length > max) fields[key] = [`Nhập nội dung dạng chữ, tối đa ${max} ký tự.`];
      else values[key] = value.trim();
    }
    const portraitAssetId = Object.hasOwn(body, "portraitAssetId") ? body.portraitAssetId : current?.portrait_asset_id ?? null;
    const logoAssetId = Object.hasOwn(body, "logoAssetId") ? body.logoAssetId : current?.logo_asset_id ?? null;
    for (const [key, value] of [["portraitAssetId", portraitAssetId], ["logoAssetId", logoAssetId]] as const) {
      if (value !== null && (typeof value !== "string" || !uuidPattern.test(value))) fields[key] = ["Chọn ảnh hợp lệ hoặc gỡ ảnh hiện tại."];
    }
    if (Object.keys(fields).length) return validationResponse(fields);

    const portraitId = portraitAssetId as string | null;
    const logoId = logoAssetId as string | null;
    const assetIds = [...new Set([portraitId, logoId].filter((id): id is string => Boolean(id)))];
    if (assetIds.length) {
      const assets = await postgresQuery<{ id: string }>(
        "SELECT id FROM media_assets WHERE id = ANY($1::uuid[]) AND mime_type IN ('image/jpeg', 'image/png', 'image/webp') AND byte_size > 0 AND byte_size <= 15728640",
        [assetIds]
      );
      if (assets.rows.length !== assetIds.length) return validationResponse({ portraitAssetId: ["Ảnh không tồn tại hoặc không hợp lệ. Hãy tải ảnh lại từ trang này."] });
    }
    const result = await postgresQuery<LanyardRow>(`
      INSERT INTO portfolio_lanyard (
        id, institution_name, card_label, holder_name, faculty_name, program_name,
        student_code, academic_year, portrait_asset_id, logo_asset_id, updated_at
      ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8::uuid, $9::uuid, now())
      ON CONFLICT (id) DO UPDATE SET
        institution_name = EXCLUDED.institution_name,
        card_label = EXCLUDED.card_label,
        holder_name = EXCLUDED.holder_name,
        faculty_name = EXCLUDED.faculty_name,
        program_name = EXCLUDED.program_name,
        student_code = EXCLUDED.student_code,
        academic_year = EXCLUDED.academic_year,
        portrait_asset_id = EXCLUDED.portrait_asset_id,
        logo_asset_id = EXCLUDED.logo_asset_id,
        updated_at = now()
      RETURNING *
    `, [
      values.institutionName, values.cardLabel, values.holderName, values.facultyName,
      values.programName, values.studentCode, values.academicYear, portraitId, logoId
    ]);
    revalidatePath("/", "page");
    revalidatePath("/api/v1/lanyard");
    return NextResponse.json({ data: responseData(result.rows[0] ?? null) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
