import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { buildLanyardCardSvg } from "@/features/portfolio/server/lanyard-card";
import { getLanyardRecord } from "@/features/portfolio/server/lanyard-data";
import { supabaseStorageFetch } from "@/lib/supabase-rest";
import { apiErrorResponse, apiFailureResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

function storagePath(key: string) {
  return key.split("/").map(encodeURIComponent).join("/");
}

async function imageData(key: string | null, mimeType: string | null, byteSize: number | null) {
  if (!key || !mimeType || !byteSize || byteSize > 15 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(mimeType)) return null;
  const result = await supabaseStorageFetch(`object/authenticated/portfolio-private/${storagePath(key)}`);
  if (!result.ok || !result.body) return null;
  const bytes = Buffer.from(await result.arrayBuffer());
  if (!bytes.length || bytes.length > 15 * 1024 * 1024) return null;
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

export async function GET(request: Request) {
  const face = new URL(request.url).searchParams.get("side") === "back" ? "back" : "front";
  try {
    const row = await getLanyardRecord();
    if (!row) return apiFailureResponse("NOT_FOUND", "Chưa có dữ liệu thẻ lanyard.", 404);
    const [portrait, logo, officialLogo, officialCrest] = await Promise.all([
      imageData(row.portrait_storage_key, row.portrait_mime_type, row.portrait_byte_size).catch(() => null),
      imageData(row.logo_storage_key, row.logo_mime_type, row.logo_byte_size).catch(() => null),
      readFile(path.join(process.cwd(), "public", "images", "van-lang-university-logo.png"))
        .then((bytes) => `data:image/png;base64,${bytes.toString("base64")}`)
        .catch(() => null),
      readFile(path.join(process.cwd(), "public", "images", "van-lang-university-crest.png"))
        .then((bytes) => `data:image/png;base64,${bytes.toString("base64")}`)
        .catch(() => null)
    ]);
    const svg = buildLanyardCardSvg(row, face, face === "front" ? portrait : null, logo, officialLogo, officialCrest);
    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
