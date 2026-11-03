import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { safeDatabaseError } from "@/lib/postgres";

function domainError(error: unknown) {
  const message = error instanceof Error ? error.message.toUpperCase() : "";
  const rawMessage = error instanceof Error ? error.message : "";
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  if (rawMessage.includes("portfolio_certificates_image_asset_id_fkey") && rawMessage.includes("media_assets")) {
    return { status: 409, code: "MEDIA_IN_USE", message: "Ảnh còn được gắn với một chứng chỉ. Gỡ ảnh khỏi mọi mục trước khi xóa." };
  }
  if (message.includes("STALE_WRITE") || message.includes("DUPLICATE KEY") || message.includes("23505")
    || message.includes("GROUP_IN_USE") || message.includes("MEDIA_IN_USE") || code === "23505" || code === "40001" || code === "40P01") {
    return { status: 409, code: message.includes("STALE_WRITE") ? "STALE_WRITE" : "CONFLICT", message: "Dữ liệu vừa thay đổi hoặc đang được mục khác sử dụng." };
  }
  if (message.includes("NOT_FOUND")) {
    return { status: 404, code: "NOT_FOUND", message: "Không tìm thấy dữ liệu yêu cầu." };
  }
  if (["ARTWORK_RIGHTS_NOT_APPROVED", "ARTWORK_IMAGE_ALT_REQUIRED", "PROJECT_CONTENT_INCOMPLETE", "CASE_STUDY_INCOMPLETE", "UNPUBLISH_BEFORE_REVOKING_RIGHTS", "COVER_MUST_BE_IN_GALLERY",
    "CERTIFICATE_IMAGE_MISSING", "CERTIFICATE_IMAGE_ALT_REQUIRED", "CERTIFICATE_IMAGE_METADATA_INCOMPLETE", "CERTIFICATE_IMAGE_MIME_UNSUPPORTED"].some((businessCode) => message.includes(businessCode))) {
    return { status: 422, code: "BUSINESS_RULE_VIOLATION", message: "Mục này chưa đáp ứng điều kiện nghiệp vụ." };
  }
  if (["23502", "23503", "23514", "22023", "22P02"].includes(code) || message.includes("INVALID_PROJECT")) {
    return { status: 422, code: "VALIDATION_ERROR", message: "Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường bắt buộc." };
  }
  return safeDatabaseError(error);
}

export function apiErrorResponse(error: unknown, options: { status?: number; code?: string; message?: string } = {}) {
  const requestId = randomUUID();
  const safe = options.status && options.code && options.message
      ? { status: options.status, code: options.code, message: options.message }
      : domainError(error).code !== "DATABASE_REQUEST_FAILED"
        ? domainError(error)
        : safeDatabaseError(error);
  if (safe.status >= 500) console.error("Portfolio API request failed", { requestId, code: safe.code });
  return NextResponse.json({
    error: { code: safe.code, message: safe.message, requestId }
  }, { status: safe.status, headers: { "Cache-Control": "no-store" } });
}

export function validationResponse(fields: Record<string, string[]>) {
  return NextResponse.json({
    error: { code: "VALIDATION_ERROR", message: "Dữ liệu chưa hợp lệ.", fields, requestId: randomUUID() }
  }, { status: 422, headers: { "Cache-Control": "no-store" } });
}

export function apiFailureResponse(code: string, message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({
    error: { code, message, requestId: randomUUID() }
  }, { status, headers: { "Cache-Control": "no-store", ...Object.fromEntries(new Headers(headers).entries()) } });
}

export function parseJsonResponseError(message: string, status = 400) {
  return NextResponse.json({
    error: { code: status === 400 ? "INVALID_BODY" : "INVALID_INPUT", message, requestId: randomUUID() }
  }, { status, headers: { "Cache-Control": "no-store" } });
}
