import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, adminSessionCookieOptions, signOutAdmin } from "@/lib/admin-auth";
import { apiFailureResponse } from "@/lib/api-response";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return apiFailureResponse("INVALID_ORIGIN", "Yêu cầu không hợp lệ.", 403);
  }

  await signOutAdmin();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", adminSessionCookieOptions(0));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
