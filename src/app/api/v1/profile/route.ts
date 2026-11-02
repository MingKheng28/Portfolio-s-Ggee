import { NextResponse } from "next/server";
import { postgresQuery, safeDatabaseError } from "@/lib/postgres";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [profileResult, settingsResult, linksResult] = await Promise.all([
      postgresQuery<Record<string, unknown>>("SELECT display_name, headline, intro, biography, email, location, availability, seo_title, seo_description FROM portfolio_profile WHERE id = 1"),
      postgresQuery<Record<string, unknown>>("SELECT hero_eyebrow, hero_title, hero_emphasis, work_intro, services_intro, contact_intro FROM site_settings WHERE id = 1"),
      postgresQuery<Record<string, unknown>>("SELECT label, url, sort_order FROM social_links WHERE is_public ORDER BY sort_order, label")
    ]);
    const profile = profileResult.rows[0] ?? null;
    const settings = settingsResult.rows[0] ?? null;
    if (!profile && !settings) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Chưa có nội dung hồ sơ công khai." } }, { status: 404 });
    return NextResponse.json({
      data: { profile, settings, socialLinks: linksResult.rows }
    }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    const result = safeDatabaseError(error);
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
  }
}
