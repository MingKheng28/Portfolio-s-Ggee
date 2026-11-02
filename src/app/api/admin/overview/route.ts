import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getSupabaseStatus, supabaseRest } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

async function countRows(table: string, filters = "") {
  const result = await supabaseRest<unknown[]>(`${table}?select=id${filters}`, {
    range: "0-0",
    prefer: "count=exact"
  });
  return result.count ?? (Array.isArray(result.data) ? result.data.length : 0);
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const config = getSupabaseStatus();
  if (!config.urlConfigured || !config.adminKeyConfigured) {
    return NextResponse.json({
      database: {
        connected: false,
        configured: config.urlConfigured && config.adminKeyConfigured,
        missingSetting: !config.urlConfigured
          ? "NEXT_PUBLIC_SUPABASE_URL"
          : "SUPABASE_SECRET_KEY"
      },
      stats: { projects: 0, published: 0, drafts: 0, newMessages: 0 }
    }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const [projects, published, drafts, newMessages] = await Promise.all([
      countRows("projects"),
      countRows("projects", "&status=eq.published"),
      countRows("projects", "&status=eq.draft"),
      countRows("contact_messages", "&status=eq.new")
    ]);

    return NextResponse.json({
      database: { connected: true, configured: true },
      stats: { projects, published, drafts, newMessages }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      database: {
        connected: false,
        configured: true,
        message: "Không kết nối được database. Hãy kiểm tra URL, khóa server và schema đã triển khai."
      },
      stats: { projects: 0, published: 0, drafts: 0, newMessages: 0 }
    }, { headers: { "Cache-Control": "no-store" } });
  }
}
