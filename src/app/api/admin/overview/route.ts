import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getDatabaseStatus, postgresQuery } from "@/lib/postgres";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const config = getDatabaseStatus();
  if (!config.configured) {
    return NextResponse.json({
      database: {
        connected: false,
        configured: false,
        missingSetting: "DATABASE_URL"
      },
      stats: { projects: 0, published: 0, drafts: 0, newMessages: 0 }
    }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const result = await postgresQuery<{ projects: string; published: string; drafts: string; new_messages: string }>(`
      SELECT
        (SELECT count(*) FROM projects) AS projects,
        (SELECT count(*) FROM projects WHERE status = 'published') AS published,
        (SELECT count(*) FROM projects WHERE status = 'draft') AS drafts,
        (SELECT count(*) FROM contact_messages WHERE status = 'new') AS new_messages
    `);
    const counts = result.rows[0];

    return NextResponse.json({
      database: { connected: true, configured: true },
      stats: {
        projects: Number(counts?.projects ?? 0),
        published: Number(counts?.published ?? 0),
        drafts: Number(counts?.drafts ?? 0),
        newMessages: Number(counts?.new_messages ?? 0)
      }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      database: {
        connected: false,
        configured: true,
        message: "Không kết nối được database. Hãy kiểm tra DATABASE_URL pooled và schema đã triển khai."
      },
      stats: { projects: 0, published: 0, drafts: 0, newMessages: 0 }
    }, { headers: { "Cache-Control": "no-store" } });
  }
}
