import { NextResponse } from "next/server";
import { adminSessionCookieOptions, authenticateAdmin, ADMIN_SESSION_COOKIE } from "@/lib/admin-auth";
import { readJsonBody } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; expiresAt: number }>();

function clientKey(request: Request) {
  return request.headers.get("x-real-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "local";
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: { code: "INVALID_ORIGIN", message: "Yêu cầu không hợp lệ." } }, { status: 403 });
  }

  const key = clientKey(request);
  const now = Date.now();
  const current = attempts.get(key);
  if (current && current.expiresAt > now && current.count >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Bạn đã thử đăng nhập quá nhiều lần. Hãy thử lại sau 15 phút." } },
      { status: 429, headers: { "Retry-After": String(Math.ceil((current.expiresAt - now) / 1000)) } }
    );
  }

  const parsed = await readJsonBody(request);
  if ("error" in parsed) {
    return NextResponse.json({ error: { code: "INVALID_BODY", message: parsed.error } }, { status: 400 });
  }
  const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)
    ? parsed.value as Record<string, unknown>
    : {};
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (username.length > 320 || password.length < 1 || password.length > 1024) {
    attempts.set(key, {
      count: current && current.expiresAt > now ? current.count + 1 : 1,
      expiresAt: current && current.expiresAt > now ? current.expiresAt : now + ATTEMPT_WINDOW_MS
    });
    return NextResponse.json({ error: { code: "INVALID_CREDENTIALS", message: "Email hoặc mật khẩu không đúng." } }, { status: 401 });
  }

  const result = await authenticateAdmin(username, password);
  if (!result.ok) {
    if (result.status === 401) {
      attempts.set(key, {
        count: current && current.expiresAt > now ? current.count + 1 : 1,
        expiresAt: current && current.expiresAt > now ? current.expiresAt : now + ATTEMPT_WINDOW_MS
      });
    }
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  attempts.delete(key);
  const response = NextResponse.json({ authenticated: true, user: { email: result.user.email } });
  response.cookies.set(ADMIN_SESSION_COOKIE, result.value, adminSessionCookieOptions(result.maxAge));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
