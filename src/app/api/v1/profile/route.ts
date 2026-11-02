import { NextResponse } from "next/server";
import { safeDatabaseError, supabaseRest } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [profileResult, settingsResult, linksResult] = await Promise.all([
      supabaseRest<Array<Record<string, unknown>>>(
        "portfolio_profile?select=display_name,headline,intro,biography,email,location,availability,seo_title,seo_description&id=eq.1",
        { keyType: "admin" }
      ),
      supabaseRest<Array<Record<string, unknown>>>(
        "site_settings?select=hero_eyebrow,hero_title,hero_emphasis,work_intro,services_intro,contact_intro&id=eq.1",
        { keyType: "admin" }
      ),
      supabaseRest<Array<Record<string, unknown>>>(
        "social_links?select=label,url,sort_order&is_public=eq.true&order=sort_order.asc,label.asc",
        { keyType: "admin" }
      )
    ]);
    const profile = Array.isArray(profileResult.data) ? profileResult.data[0] ?? null : null;
    const settings = Array.isArray(settingsResult.data) ? settingsResult.data[0] ?? null : null;
    if (!profile && !settings) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Chưa có nội dung hồ sơ công khai." } }, { status: 404 });
    return NextResponse.json({
      data: { profile, settings, socialLinks: linksResult.data ?? [] }
    }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    const result = safeDatabaseError(error);
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
  }
}
