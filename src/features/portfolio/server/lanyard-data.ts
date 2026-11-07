import "server-only";

import type { LanyardCardContent } from "@/features/portfolio/server/lanyard-card";
import { getDatabaseStatus, postgresQuery } from "@/lib/postgres";
import { supabaseRest } from "@/lib/supabase-rest";

export type LanyardRecord = LanyardCardContent & {
  updated_at: string | null;
  portrait_storage_key: string | null;
  portrait_mime_type: string | null;
  portrait_byte_size: number | null;
  logo_storage_key: string | null;
  logo_mime_type: string | null;
  logo_byte_size: number | null;
};

type SupabaseLanyardRow = {
  institution_name: string;
  card_label: string;
  holder_name: string;
  faculty_name: string;
  program_name: string;
  student_code: string;
  academic_year: string;
  portrait_asset_id: string | null;
  logo_asset_id: string | null;
  updated_at: string | null;
};

type SupabaseMediaAsset = {
  storage_key: string | null;
  mime_type: string | null;
  byte_size: number | null;
};

async function readPostgresLanyard() {
  const result = await postgresQuery<LanyardRecord>(`
    SELECT l.institution_name AS "institutionName", l.card_label AS "cardLabel",
      l.holder_name AS "holderName", l.faculty_name AS "facultyName", l.program_name AS "programName",
      l.student_code AS "studentCode", l.academic_year AS "academicYear",
      l.updated_at::text AS updated_at,
      portrait.storage_key AS portrait_storage_key, portrait.mime_type AS portrait_mime_type,
      portrait.byte_size AS portrait_byte_size, logo.storage_key AS logo_storage_key,
      logo.mime_type AS logo_mime_type, logo.byte_size AS logo_byte_size
    FROM portfolio_lanyard l
    LEFT JOIN media_assets portrait ON portrait.id = l.portrait_asset_id
    LEFT JOIN media_assets logo ON logo.id = l.logo_asset_id
    WHERE l.id = 1 LIMIT 1
  `);

  return result.rows[0] ?? null;
}

async function readSupabaseMediaAsset(id: string | null) {
  if (!id) return null;

  const query = new URLSearchParams({
    select: "storage_key,mime_type,byte_size",
    id: `eq.${id}`,
    limit: "1"
  });
  const result = await supabaseRest<SupabaseMediaAsset[]>(`media_assets?${query.toString()}`);
  return result.data?.[0] ?? null;
}

async function readSupabaseLanyard() {
  const query = new URLSearchParams({
    select: "institution_name,card_label,holder_name,faculty_name,program_name,student_code,academic_year,portrait_asset_id,logo_asset_id,updated_at",
    id: "eq.1",
    limit: "1"
  });
  const result = await supabaseRest<SupabaseLanyardRow[]>(`portfolio_lanyard?${query.toString()}`);
  const row = result.data?.[0];
  if (!row) return null;

  const [portrait, logo] = await Promise.all([
    readSupabaseMediaAsset(row.portrait_asset_id),
    readSupabaseMediaAsset(row.logo_asset_id)
  ]);

  return {
    institutionName: row.institution_name,
    cardLabel: row.card_label,
    holderName: row.holder_name,
    facultyName: row.faculty_name,
    programName: row.program_name,
    studentCode: row.student_code,
    academicYear: row.academic_year,
    updated_at: row.updated_at,
    portrait_storage_key: portrait?.storage_key ?? null,
    portrait_mime_type: portrait?.mime_type ?? null,
    portrait_byte_size: portrait?.byte_size ?? null,
    logo_storage_key: logo?.storage_key ?? null,
    logo_mime_type: logo?.mime_type ?? null,
    logo_byte_size: logo?.byte_size ?? null
  } satisfies LanyardRecord;
}

export async function getLanyardRecord() {
  if (getDatabaseStatus().configured) {
    try {
      const row = await readPostgresLanyard();
      if (row) return row;
    } catch {
      // Use the server-only Supabase Data API when direct PostgreSQL is unreachable.
    }
  }

  return readSupabaseLanyard();
}
