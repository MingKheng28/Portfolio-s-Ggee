import { NextResponse } from "next/server";
import { safeDatabaseError, supabaseRest } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [skills, services, process, experiences, socialLinks, faqs, groups] = await Promise.all([
      supabaseRest<Array<Record<string, unknown>>>("skills?select=id,name,category,sort_order&is_public=eq.true&order=sort_order.asc,name.asc", { keyType: "admin" }),
      supabaseRest<Array<Record<string, unknown>>>("services?select=id,title,description,sort_order&is_public=eq.true&order=sort_order.asc,title.asc", { keyType: "admin" }),
      supabaseRest<Array<Record<string, unknown>>>("process_steps?select=id,title,detail,sort_order&is_public=eq.true&order=sort_order.asc,title.asc", { keyType: "admin" }),
      supabaseRest<Array<Record<string, unknown>>>("experiences?select=id,organization,role,description,started_on,ended_on,sort_order&is_public=eq.true&order=sort_order.asc,started_on.desc", { keyType: "admin" }),
      supabaseRest<Array<Record<string, unknown>>>("social_links?select=id,label,url,sort_order&is_public=eq.true&order=sort_order.asc,label.asc", { keyType: "admin" }),
      supabaseRest<Array<Record<string, unknown>>>("faqs?select=id,question,answer,sort_order&is_public=eq.true&order=sort_order.asc,id.asc", { keyType: "admin" }),
      supabaseRest<Array<Record<string, unknown>>>("project_groups?select=id,slug,name,description,sort_order&is_public=eq.true&order=sort_order.asc,name.asc", { keyType: "admin" })
        .catch(() => ({ data: [] as Array<Record<string, unknown>>, count: undefined, status: 200 }))
    ]);

    return NextResponse.json({
      data: {
        skills: skills.data ?? [],
        services: services.data ?? [],
        process: process.data ?? [],
        experiences: experiences.data ?? [],
        socialLinks: socialLinks.data ?? [],
        faqs: faqs.data ?? [],
        projectGroups: groups.data ?? []
      }
    }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    const result = safeDatabaseError(error);
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
  }
}
