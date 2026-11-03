import { NextResponse } from "next/server";
import { postgresQuery } from "@/lib/postgres";
import { supabaseStorageFetch } from "@/lib/supabase-rest";
import { apiFailureResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };
type AssetRow = {
  id: string;
  storage_key: string;
  mime_type: string;
  byte_size: number;
  width: number | null;
  height: number | null;
  sha256: string | null;
};

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const bucketName = () => "portfolio-private";

function notFound() {
  return apiFailureResponse("NOT_FOUND", "Không tìm thấy hình ảnh.", 404);
}

function storagePath(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

export async function GET(request: Request, { params }: RouteContext) {
  const { assetId } = await params;
  if (!uuidPattern.test(assetId)) return notFound();

  try {
    const assetResult = await postgresQuery<AssetRow & { cover_used: boolean; gallery_used: boolean; lanyard_used: boolean; certificate_used: boolean }>(`
      SELECT ma.id, ma.storage_key, ma.mime_type, ma.byte_size, ma.width, ma.height, ma.sha256,
        EXISTS (SELECT 1 FROM projects p WHERE p.cover_asset_id = ma.id AND p.status = 'published' AND p.published_at IS NOT NULL
          AND (p.group_id IS NULL OR EXISTS (SELECT 1 FROM project_groups g WHERE g.id = p.group_id AND g.is_public))) AS cover_used,
        EXISTS (SELECT 1 FROM project_media pm JOIN projects p ON p.id = pm.project_id WHERE pm.asset_id = ma.id
          AND p.status = 'published' AND p.published_at IS NOT NULL
          AND (p.group_id IS NULL OR EXISTS (SELECT 1 FROM project_groups g WHERE g.id = p.group_id AND g.is_public))) AS gallery_used,
        EXISTS (SELECT 1 FROM portfolio_lanyard l WHERE l.portrait_asset_id = ma.id OR l.logo_asset_id = ma.id) AS lanyard_used,
        EXISTS (SELECT 1 FROM portfolio_certificates pc WHERE pc.image_asset_id = ma.id AND pc.status = 'published' AND pc.published_at IS NOT NULL) AS certificate_used
      FROM media_assets ma WHERE ma.id = $1::uuid LIMIT 1
    `, [assetId]);
    const asset = assetResult.rows[0];
    if (!asset || (!asset.cover_used && !asset.gallery_used && !asset.lanyard_used && !asset.certificate_used)
      || !allowedMimeTypes.has(asset.mime_type) || asset.byte_size <= 0 || asset.byte_size > 15 * 1024 * 1024) {
      return notFound();
    }

    const entityTag = `"${asset.sha256 || `${asset.id}-${asset.byte_size}`}"`;
    if (request.headers.get("if-none-match")?.split(",").map((value) => value.trim()).includes(entityTag)) {
      return new Response(null, { status: 304, headers: { ETag: entityTag, "Cache-Control": "public, max-age=60, s-maxage=300" } });
    }

    const storage = await supabaseStorageFetch(
      `object/authenticated/${encodeURIComponent(bucketName())}/${storagePath(asset.storage_key)}`
    );
    if (!storage.ok || !storage.body) return notFound();

    return new Response(storage.body, {
      status: 200,
      headers: {
        "Content-Type": asset.mime_type,
        "Content-Length": String(asset.byte_size),
        "Content-Disposition": "inline",
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300",
        "ETag": entityTag,
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return NextResponse.json({
      error: { code: "MEDIA_UNAVAILABLE", message: "Không thể tải hình ảnh ở thời điểm này." }
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
