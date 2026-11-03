import { NextResponse } from "next/server";
import { createAdminCertificate, listAdminCertificates } from "@/features/certificates/data/admin-certificates";
import { revalidateCertificates } from "@/features/certificates/server/revalidate";
import { validateCertificateWrite } from "@/features/certificates/server/certificate-validation";
import { postgresQuery } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function badRequest(message: string) {
  return apiFailureResponse("VALIDATION_ERROR", message, 400);
}

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const search = new URL(request.url).searchParams;
  const status = search.get("status");
  const type = search.get("type");
  const limitValue = search.get("limit");
  const limit = limitValue === null ? 24 : Number(limitValue);

  if (status && status !== "draft" && status !== "published" && status !== "archived") return badRequest("status không hợp lệ.");
  if (type && type !== "certificate" && type !== "degree" && type !== "award") return badRequest("type chỉ nhận certificate, degree hoặc award.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return badRequest("limit phải nằm trong khoảng 1–100.");
  if (search.get("sort") && search.get("sort") !== "updatedAt") return badRequest("sort hiện chỉ hỗ trợ updatedAt.");

  try {
    const result = await listAdminCertificates({
      status: status as "draft" | "published" | "archived" | undefined,
      type: type as "certificate" | "degree" | "award" | undefined,
      limit,
      cursor: search.get("cursor")
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return badRequest(parsed.error ?? "Nội dung gửi lên không hợp lệ.");

  const validation = validateCertificateWrite(parsed.value);
  if (validation.fields || !validation.value) return validationResponse(validation.fields ?? {});
  const payload = validation.value;

  try {
    const referenceErrors: Record<string, string[]> = {};
    const asset = await postgresQuery<{ id: string; mime_type: string; byte_size: number; width: number | null; height: number | null }>(
      "SELECT id, mime_type, byte_size, width, height FROM media_assets WHERE id = $1::uuid LIMIT 1", [payload.imageAssetId]
    );
    if (!asset.rows.length) referenceErrors.imageAssetId = ["Ảnh chưa được tải lên hoặc không còn tồn tại."];
    else {
      const row = asset.rows[0];
      if (!allowedMimeTypes.has(row.mime_type)) referenceErrors.imageAssetId = ["Định dạng ảnh không được hỗ trợ. Chỉ nhận JPEG, PNG hoặc WebP."];
      else if (row.byte_size <= 0 || row.width === null || row.height === null) {
        referenceErrors.imageAssetId = ["Ảnh chưa được xác minh đầy đủ metadata. Hãy tải lại qua luồng upload."];
      }
    }
    if (Object.keys(referenceErrors).length) return validationResponse(referenceErrors);

    const created = await createAdminCertificate(payload);
    revalidateCertificates();
    return NextResponse.json({ data: created }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
