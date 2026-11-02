import { NextResponse } from "next/server";
import { postgresQuery } from "@/lib/postgres";
import { apiErrorResponse, apiFailureResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

type LanyardRow = {
  institution_name: string;
  card_label: string;
  holder_name: string;
  faculty_name: string;
  program_name: string;
  student_code: string;
  academic_year: string;
  portrait_asset_id: string | null;
  logo_asset_id: string | null;
};

export async function GET() {
  try {
    const result = await postgresQuery<LanyardRow>("SELECT * FROM portfolio_lanyard WHERE id = 1 LIMIT 1");
    const row = result.rows[0];
    if (!row) return apiFailureResponse("NOT_FOUND", "Chưa có dữ liệu thẻ lanyard.", 404);
    return NextResponse.json({
      data: {
        institutionName: row.institution_name,
        cardLabel: row.card_label,
        holderName: row.holder_name,
        facultyName: row.faculty_name,
        programName: row.program_name,
        studentCode: row.student_code,
        academicYear: row.academic_year,
        portraitImage: row.portrait_asset_id ? `/api/v1/media/${encodeURIComponent(row.portrait_asset_id)}` : null,
        logoImage: row.logo_asset_id ? `/api/v1/media/${encodeURIComponent(row.logo_asset_id)}` : null,
        cardImages: {
          front: "/api/v1/lanyard/card.svg?side=front",
          back: "/api/v1/lanyard/card.svg?side=back"
        }
      }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
