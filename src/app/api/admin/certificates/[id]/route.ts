import { NextResponse } from "next/server";
import {
  archiveAdminCertificate,
  getAdminCertificateById,
  updateAdminCertificate
} from "@/features/certificates/data/admin-certificates";
import { revalidateCertificates } from "@/features/certificates/server/revalidate";
import {
  mergeCertificatePatch,
  validateCertificateWrite,
  validateExpectedUpdatedAt
} from "@/features/certificates/server/certificate-validation";
import { postgresQuery } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function badRequest(message: string) {
  return apiFailureResponse("VALIDATION_ERROR", message, 400);
}

function toWrite(current: NonNullable<Awaited<ReturnType<typeof getAdminCertificateById>>>) {
  return {
    label: current.label,
    certificateType: current.certificateType,
    imageAssetId: current.image?.assetId ?? "",
    sortOrder: current.sortOrder
  };
}

async function verifyAsset(payload: { imageAssetId?: string }, fields: Record<string, string[]>, requireAltText = false) {
  if (!payload.imageAssetId) return;
  const asset = await postgresQuery<{ id: string; mime_type: string; byte_size: number; width: number | null; height: number | null; alt_text: string | null }>(
    `SELECT ma.id, ma.mime_type, ma.byte_size, ma.width, ma.height,
      COALESCE(t.alt_text, NULLIF(ma.alt_text, '')) AS alt_text
    FROM media_assets ma
    LEFT JOIN media_asset_translations t ON t.asset_id = ma.id AND t.locale = 'vi'
    WHERE ma.id = $1::uuid LIMIT 1`, [payload.imageAssetId]
  );
  if (!asset.rows.length) fields.imageAssetId = ["Ảnh chưa được tải lên hoặc không còn tồn tại."];
  else {
    const row = asset.rows[0];
    if (!allowedMimeTypes.has(row.mime_type)) fields.imageAssetId = ["Định dạng ảnh không được hỗ trợ. Chỉ nhận JPEG, PNG hoặc WebP."];
    else if (row.byte_size <= 0 || row.width === null || row.height === null) {
      fields.imageAssetId = ["Ảnh chưa được xác minh đầy đủ metadata. Hãy tải lại qua luồng upload."];
    } else if (requireAltText && !row.alt_text?.trim()) {
      fields.imageAssetId = ["Ảnh mới cần alt text tiếng Việt trước khi thay ảnh của mục đã xuất bản."];
    }
  }
}

export async function GET(_request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  try {
    const certificate = await getAdminCertificateById(id);
    if (!certificate) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    return NextResponse.json({ data: certificate }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  const parsed = await readJsonBody(request);
  if ("error" in parsed) return badRequest(parsed.error ?? "Nội dung gửi lên không hợp lệ.");
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return badRequest("Nội dung gửi lên phải là object JSON.");
  const body = parsed.value as Record<string, unknown>;
  const expectedUpdatedAt = body.expectedUpdatedAt ?? request.headers.get("if-match")?.replace(/^W\//, "").replace(/^"|"$/g, "");
  if (!validateExpectedUpdatedAt(expectedUpdatedAt)) return badRequest("Cần gửi expectedUpdatedAt hợp lệ để tránh ghi đè thay đổi mới.");

  const partialValidation = validateCertificateWrite(body, { partial: true });
  if (partialValidation.fields || !partialValidation.value) return validationResponse(partialValidation.fields ?? {});

  try {
    const current = await getAdminCertificateById(id);
    if (!current) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    const patch = partialValidation.value;
    const merged = mergeCertificatePatch(toWrite(current), patch);
    const fullValidation = validateCertificateWrite(merged);
    if (fullValidation.fields || !fullValidation.value) return validationResponse(fullValidation.fields ?? {});
    const payload = fullValidation.value;

    const referenceErrors: Record<string, string[]> = {};
    await verifyAsset(payload, referenceErrors, current.status === "published" && payload.imageAssetId !== current.image?.assetId);
    if (Object.keys(referenceErrors).length) return validationResponse(referenceErrors);

    const updated = await updateAdminCertificate(id, payload, expectedUpdatedAt as string);
    revalidateCertificates();
    return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  if (!uuidPattern.test(id)) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);

  try {
    const archived = await archiveAdminCertificate(id);
    if (!archived) return apiFailureResponse("NOT_FOUND", "Không tìm thấy mục.", 404);
    revalidateCertificates();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
