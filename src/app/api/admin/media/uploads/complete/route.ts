import { NextResponse } from "next/server";
import { inspectImageBytes } from "@/features/projects/server/image-validation";
import { getSupabaseConfig, supabaseStorageFetch } from "@/lib/supabase-rest";
import { postgresQuery, postgresRpc } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse, validationResponse } from "@/lib/api-response";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const bucketName = () => "portfolio-private";
const encodeStoragePath = (key: string) => key.split("/").map(encodeURIComponent).join("/");

type UploadIntent = {
  id: string;
  bucket_id: string;
  object_key: string;
  expected_mime_type: string;
  expected_byte_size: number;
  expires_at: string;
  completed_asset_id: string | null;
};

type Asset = { id: string; mime_type: string; byte_size: number; width: number | null; height: number | null; alt_text: string | null };

async function readBoundedBody(response: Response, maxBytes: number) {
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > maxBytes) throw new Error("IMAGE_SIZE_INVALID");
  if (!response.body) throw new Error("IMAGE_BODY_MISSING");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("IMAGE_SIZE_INVALID");
    }
    chunks.push(value);
  }
  const result = Buffer.allocUnsafe(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

async function removeUploadObject(intent: UploadIntent) {
  await supabaseStorageFetch(`object/${encodeURIComponent(intent.bucket_id)}/${encodeStoragePath(intent.object_key)}`, {
    method: "DELETE"
  }).catch(() => null);
}

async function assetResponse(assetId: string) {
  const asset = await postgresQuery<Asset>(
    "SELECT id, mime_type, byte_size, width, height, alt_text FROM media_assets WHERE id = $1::uuid LIMIT 1", [assetId]
  );
  const row = asset.rows[0];
  if (!row) return null;
  return {
    assetId: row.id,
    url: `/api/admin/media/${encodeURIComponent(row.id)}`,
    mimeType: row.mime_type,
    byteSize: row.byte_size,
    width: row.width,
    height: row.height,
    altText: row.alt_text
  };
}

export async function POST(request: Request) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  const parsed = await readJsonBody(request);
  if ("error" in parsed) return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)
    ? parsed.value as Record<string, unknown>
    : {};
  if (Object.keys(body).some((key) => key !== "uploadId") || typeof body.uploadId !== "string" || !uuidPattern.test(body.uploadId)) {
    return validationResponse({ uploadId: ["Cần uploadId hợp lệ."] });
  }

  let intent: UploadIntent | undefined;
  try {
    const intentResult = await postgresQuery<UploadIntent>(
      `SELECT id, bucket_id, object_key, expected_mime_type, expected_byte_size, expires_at, completed_asset_id
       FROM media_upload_intents WHERE id = $1::uuid LIMIT 1`, [body.uploadId]
    );
    intent = intentResult.rows[0];
    if (!intent) return apiFailureResponse("UPLOAD_INTENT_NOT_FOUND", "Không tìm thấy lượt tải ảnh.", 404);
    if (intent.bucket_id !== bucketName()) return apiFailureResponse("UPLOAD_INTENT_INVALID", "Lượt tải ảnh không thuộc bucket được cấu hình.", 409);
    if (intent.completed_asset_id) {
      const completed = await assetResponse(intent.completed_asset_id);
      return completed ? NextResponse.json({ data: completed }, { headers: { "Cache-Control": "no-store" } })
        : apiFailureResponse("MEDIA_NOT_FOUND", "Tệp đã hoàn tất nhưng không còn metadata.", 404);
    }
    if (Date.parse(intent.expires_at) <= Date.now()) {
      return apiFailureResponse("UPLOAD_INTENT_EXPIRED", "Lượt tải ảnh đã hết hạn. Hãy tạo lượt tải mới.", 410);
    }

    const stored = await supabaseStorageFetch(
      `object/authenticated/${encodeURIComponent(intent.bucket_id)}/${encodeStoragePath(intent.object_key)}`
    );
    if (stored.status === 404) {
      return apiFailureResponse("UPLOAD_INCOMPLETE", "Ảnh chưa được tải lên Storage.", 409);
    }
    if (!stored.ok) throw new Error("STORAGE_READ_FAILED");
    const bytes = await readBoundedBody(stored, MAX_FILE_BYTES);
    const image = inspectImageBytes(bytes, MAX_FILE_BYTES);
    if (image.mimeType !== intent.expected_mime_type || image.byteSize !== Number(intent.expected_byte_size)) {
      await removeUploadObject(intent);
      await postgresQuery("DELETE FROM media_upload_intents WHERE id = $1::uuid", [intent.id]).catch(() => null);
      return validationResponse({ file: ["Định dạng hoặc dung lượng thực tế không khớp với lượt tải đã tạo."] });
    }

    const rpc = await postgresRpc<{ assetId?: string }>("portfolio_admin_complete_upload", {
      p_upload_id: intent.id,
      p_mime_type: image.mimeType,
      p_byte_size: image.byteSize,
      p_width: image.width,
      p_height: image.height,
      p_sha256: image.sha256
    });
    const assetId = rpc.data?.assetId;
    if (!assetId) throw new Error("UPLOAD_COMPLETION_RETURNED_NO_ASSET");
    const data = await assetResponse(assetId);
    if (!data) throw new Error("COMPLETED_MEDIA_NOT_FOUND");
    return NextResponse.json({ data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (intent && error instanceof Error && /IMAGE_|SIGNATURE|DIMENSIONS/.test(error.message)) {
      await removeUploadObject(intent);
      await postgresQuery("DELETE FROM media_upload_intents WHERE id = $1::uuid", [intent.id]).catch(() => null);
      return validationResponse({ file: ["Tệp không phải ảnh hợp lệ hoặc vượt giới hạn kích thước." ] });
    }
    return apiErrorResponse(error);
  }
}
