import { NextResponse } from "next/server";
import { requireAdminApiUser } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireAdminApiUser();
  if (access instanceof Response) return access;
  return NextResponse.json({ authenticated: true, user: { username: access.username, role: "admin" } }, {
    headers: { "Cache-Control": "no-store" }
  });
}
