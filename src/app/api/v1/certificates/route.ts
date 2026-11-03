import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getPublicCertificates } from "@/features/certificates/data/public-certificates";
import { safeDatabaseError } from "@/lib/postgres";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicCertificates();
    return NextResponse.json({ data }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" }
    });
  } catch (error) {
    const safe = safeDatabaseError(error);
    return NextResponse.json({
      error: { code: safe.code, message: safe.message, requestId: randomUUID() }
    }, { status: safe.status, headers: { "Cache-Control": "no-store" } });
  }
}
