import { NextResponse } from "next/server";
import { getHomeViewConfig } from "@/features/home/server/home-config";

export const dynamic = "force-dynamic";

/**
 * Public view of the Home story configuration: enabled sections in render
 * order and the enabled navigation items with validated targets. Draft state,
 * admin metadata and internal fields are never exposed here.
 */
export async function GET() {
  const config = await getHomeViewConfig();
  return NextResponse.json({
    data: {
      sections: config.sections.map((section) => ({ key: section.key, isEnabled: section.isEnabled })),
      navigation: config.navigation
    }
  }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
