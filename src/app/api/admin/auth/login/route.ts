import { NextResponse } from "next/server";
import { adminSessionCookieOptions, authenticateAdmin, ADMIN_SESSION_COOKIE } from "@/lib/admin-auth";
import { readJsonBody } from "@/lib/admin-api";
import { apiFailureResponse } from "@/lib/api-response";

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
  if (!origin || origin !== new URL(request.url).origin) {
    return apiFailureResponse("INVALID_ORIGIN", "Yêu cầu không hợp lệ.", 403);
  }

  const key = clientKey(request);
  const now = Date.now();
  const current = attempts.get(key);
  if (current && current.expiresAt > now && current.count >= MAX_ATTEMPTS) {
    return apiFailureResponse("RATE_LIMITED", "Bạn đã thử đăng nhập quá nhiều lần. Hãy thử lại sau 15 phút.", 429, {
      "Retry-After": String(Math.ceil((current.expiresAt - now) / 1000))
    });
  }

  const parsed = await readJsonBody(request);
  if ("error" in parsed) {
    return apiFailureResponse("INVALID_BODY", parsed.error ?? "Nội dung gửi lên không hợp lệ.", 400);
  }
  const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)
    ? parsed.value as Record<string, unknown>
    : {};
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (Object.keys(body).some((key) => key !== "username" && key !== "password")
    || !username.trim() || username.length > 200 || password.length < 1 || password.length > 1024) {
    attempts.set(key, {
      count: current && current.expiresAt > now ? current.count + 1 : 1,
      expiresAt: current && current.expiresAt > now ? current.expiresAt : now + ATTEMPT_WINDOW_MS
    });
    return apiFailureResponse("INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không đúng.", 401);
  }

  const result = await authenticateAdmin(username, password);
  if (!result.ok) {
    if (result.status === 401) {
      attempts.set(key, {
        count: current && current.expiresAt > now ? current.count + 1 : 1,
        expiresAt: current && current.expiresAt > now ? current.expiresAt : now + ATTEMPT_WINDOW_MS
      });
    }
    return apiFailureResponse(result.code, result.message, result.status);
  }

  attempts.delete(key);
  const response = NextResponse.json({ authenticated: true, user: { username: result.user.username, role: "admin" } });
  response.cookies.set(ADMIN_SESSION_COOKIE, result.value, adminSessionCookieOptions(result.maxAge));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
