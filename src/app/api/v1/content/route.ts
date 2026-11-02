import { NextResponse } from "next/server";
import { postgresQuery, safeDatabaseError } from "@/lib/postgres";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [skills, services, process, experiences, socialLinks, faqs, groups] = await Promise.all([
      postgresQuery<Record<string, unknown>>("SELECT id, name, category, sort_order FROM skills WHERE is_public ORDER BY sort_order, name"),
      postgresQuery<Record<string, unknown>>("SELECT id, title, description, sort_order FROM services WHERE is_public ORDER BY sort_order, title"),
      postgresQuery<Record<string, unknown>>("SELECT id, title, detail, sort_order FROM process_steps WHERE is_public ORDER BY sort_order, title"),
      postgresQuery<Record<string, unknown>>("SELECT id, organization, role, description, started_on, ended_on, sort_order FROM experiences WHERE is_public ORDER BY sort_order, started_on DESC"),
      postgresQuery<Record<string, unknown>>("SELECT id, label, url, sort_order FROM social_links WHERE is_public ORDER BY sort_order, label"),
      postgresQuery<Record<string, unknown>>("SELECT id, question, answer, sort_order FROM faqs WHERE is_public ORDER BY sort_order, id"),
      postgresQuery<Record<string, unknown>>("SELECT id, slug, name, description, sort_order FROM project_groups WHERE is_public ORDER BY sort_order, name")
    ]);

    return NextResponse.json({
      data: {
        skills: skills.rows,
        services: services.rows,
        process: process.rows,
        experiences: experiences.rows,
        socialLinks: socialLinks.rows,
        faqs: faqs.rows,
        projectGroups: groups.rows
      }
    }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    const result = safeDatabaseError(error);
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
  }
}
