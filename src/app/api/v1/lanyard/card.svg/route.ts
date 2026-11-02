import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { buildLanyardCardSvg, type LanyardCardContent } from "@/features/portfolio/server/lanyard-card";
import { postgresQuery } from "@/lib/postgres";
import { supabaseStorageFetch } from "@/lib/supabase-rest";
import { apiErrorResponse, apiFailureResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

type LanyardRow = LanyardCardContent & {
  portrait_storage_key: string | null;
  portrait_mime_type: string | null;
  portrait_byte_size: number | null;
  logo_storage_key: string | null;
  logo_mime_type: string | null;
  logo_byte_size: number | null;
};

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
    const result = await postgresQuery<LanyardRow>(`
      SELECT l.institution_name AS "institutionName", l.card_label AS "cardLabel",
        l.holder_name AS "holderName", l.faculty_name AS "facultyName", l.program_name AS "programName",
        l.student_code AS "studentCode", l.academic_year AS "academicYear",
        portrait.storage_key AS portrait_storage_key, portrait.mime_type AS portrait_mime_type,
        portrait.byte_size AS portrait_byte_size, logo.storage_key AS logo_storage_key,
        logo.mime_type AS logo_mime_type, logo.byte_size AS logo_byte_size
      FROM portfolio_lanyard l
      LEFT JOIN media_assets portrait ON portrait.id = l.portrait_asset_id
      LEFT JOIN media_assets logo ON logo.id = l.logo_asset_id
      WHERE l.id = 1 LIMIT 1
    `);
    const row = result.rows[0];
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
