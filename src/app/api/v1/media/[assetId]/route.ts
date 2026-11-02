import { NextResponse } from "next/server";
import { supabaseRest, supabaseStorageFetch } from "@/lib/supabase-rest";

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
const bucketName = () => process.env.PORTFOLIO_STORAGE_BUCKET || "portfolio-private";

function notFound() {
  return NextResponse.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy hình ảnh." } }, { status: 404 });
}

function storagePath(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

export async function GET(request: Request, { params }: RouteContext) {
  const { assetId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(assetId)) return notFound();

  try {
    const [coverUse, galleryUse, assetResult] = await Promise.all([
      supabaseRest<Array<{ id: string }>>(
        `projects?select=id&id=not.is.null&status=eq.published&published_at=not.is.null&cover_asset_id=eq.${encodeURIComponent(assetId)}&limit=1`
      ),
      supabaseRest<Array<{ project_id: string }>>(
        `project_media?select=project_id,projects!inner(id)&asset_id=eq.${encodeURIComponent(assetId)}&projects.status=eq.published&projects.published_at=not.is.null&limit=1`
      ),
      supabaseRest<AssetRow[]>(
        `media_assets?select=id,storage_key,mime_type,byte_size,width,height,sha256&id=eq.${encodeURIComponent(assetId)}&limit=1`
      )
    ]);
    const asset = assetResult.data?.[0];
    if (!asset || (!coverUse.data?.length && !galleryUse.data?.length)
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
