import { randomUUID } from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSupabaseConfig, supabaseStorageFetch } from "@/lib/supabase-rest";
import { getPostgresPool, postgresQuery } from "@/lib/postgres";
import { readJsonBody, requireAdminApiUser } from "@/lib/admin-api";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const bucketName = () => "portfolio-private";
const encodeStoragePath = (key: string) => key.split("/").map(encodeURIComponent).join("/");

function makeSignedUrl(rawValue: unknown, token: unknown, bucket: string, key: string, baseUrl: string) {
  let candidate: URL;
  if (typeof rawValue === "string" && /^https:\/\//i.test(rawValue)) {
    candidate = new URL(rawValue);
  } else if (typeof rawValue === "string" && rawValue.startsWith("/storage/v1/")) {
    candidate = new URL(rawValue, baseUrl);
  } else if (typeof rawValue === "string" && rawValue.startsWith("/object/")) {
    candidate = new URL(`/storage/v1${rawValue}`, baseUrl);
  } else if (typeof token === "string" && token.length > 0) {
    const storagePath = `${encodeURIComponent(bucket)}/${encodeStoragePath(key)}`;
    candidate = new URL(`/storage/v1/object/upload/sign/${storagePath}?token=${encodeURIComponent(token)}`, baseUrl);
  } else {
    throw new Error("SIGNED_UPLOAD_URL_MISSING");
  }
  if (candidate.origin !== new URL(baseUrl).origin) throw new Error("SIGNED_UPLOAD_URL_ORIGIN_INVALID");
  return candidate.toString();
}

export async function POST(request: Request) {
  const principal = await requireAdminApiUser(request);
  if (principal instanceof Response) return principal;
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)
    ? parsed.value as Record<string, unknown>
    : {};
  const fields: Record<string, string[]> = {};
  for (const key of Object.keys(body)) {
    if (!["fileName", "mimeType", "byteSize", "altText"].includes(key)) fields[key] = ["Trường không được hỗ trợ."];
  }
  if (typeof body.fileName !== "string" || !body.fileName.trim() || body.fileName.length > 255) fields.fileName = ["Tên file không hợp lệ."];
  if (typeof body.mimeType !== "string" || !allowedMimeTypes.has(body.mimeType)) fields.mimeType = ["Chỉ hỗ trợ JPEG, PNG hoặc WebP."];
  if (typeof body.byteSize !== "number" || !Number.isInteger(body.byteSize) || body.byteSize < 1 || body.byteSize > MAX_FILE_BYTES) {
    fields.byteSize = ["Dung lượng file phải từ 1 byte đến 15 MB."];
  }
  if (typeof body.altText !== "string" || !body.altText.trim() || body.altText.length > 300) {
    fields.altText = ["Alt text tiếng Việt là bắt buộc và tối đa 300 ký tự."];
  }
  if (Object.keys(fields).length) return validationResponse(fields);

  const sourceName = path.basename((body.fileName as string).replace(/\\/g, "/")).replace(/[\u0000-\u001f]/g, "");
  const extensionByMime: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const uploadId = randomUUID();
  const bucket = bucketName();
  const objectKey = `admin/${uploadId}.${extensionByMime[String(body.mimeType)]}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  try {
    const client = await getPostgresPool().connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`portfolio-media-upload:${principal.id}`]);
      const recent = await client.query<{ total: number }>(`
        SELECT count(*)::integer AS total FROM media_upload_intents
        WHERE created_by_label = $1 AND created_at >= now() - interval '1 hour'
      `, [principal.username]);
      if ((recent.rows[0]?.total ?? 0) >= 30) {
        await client.query("ROLLBACK");
        return apiFailureResponse("UPLOAD_RATE_LIMITED", "Đã đạt giới hạn 30 lượt tải ảnh trong một giờ. Hãy thử lại sau.", 429, {
          "Retry-After": "3600"
        });
      }
      await client.query(`INSERT INTO media_upload_intents (
        id, created_by, created_by_label, bucket_id, object_key, original_filename,
        expected_mime_type, expected_byte_size, alt_text, expires_at
      ) VALUES ($1::uuid, NULL, $2, $3, $4, $5, $6, $7, $8, $9::timestamptz)`, [
        uploadId, principal.username, bucket, objectKey, sourceName, body.mimeType, body.byteSize,
        (body.altText as string).trim(), expiresAt
      ]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => null);
      throw error;
    } finally {
      client.release();
    }

    const signedResponse = await supabaseStorageFetch(
      `object/upload/sign/${encodeURIComponent(bucket)}/${encodeStoragePath(objectKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upsert: false })
      }
    );
    if (!signedResponse.ok) throw new Error("SIGNED_UPLOAD_CREATION_FAILED");
    const signed = await signedResponse.json() as Record<string, unknown>;
    const config = getSupabaseConfig("admin");
    const uploadUrl = makeSignedUrl(signed.signedUrl ?? signed.signedURL ?? signed.url, signed.token, bucket, objectKey, config.baseUrl);

    return NextResponse.json({ data: { uploadId, uploadUrl, expiresAt, maxFileBytes: MAX_FILE_BYTES } }, {
      status: 201,
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    await postgresQuery("DELETE FROM media_upload_intents WHERE id = $1::uuid", [uploadId]).catch(() => null);
    return apiErrorResponse(error);
  }
}
