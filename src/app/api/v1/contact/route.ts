import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { safeDatabaseError, supabaseRest } from "@/lib/supabase-rest";

export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS = 3;
const submissions = new Map<string, { count: number; expiresAt: number }>();

function throttleKey(request: Request) {
  const address = request.headers.get("x-real-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "local";
  return createHash("sha256").update(address).digest("hex");
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: { code: "INVALID_ORIGIN", message: "Yêu cầu không hợp lệ." } }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_000) return NextResponse.json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Nội dung gửi lên quá lớn." } }, { status: 413 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "INVALID_JSON", message: "Nội dung gửi lên không phải JSON hợp lệ." } }, { status: 400 });
  }

  const input = body && typeof body === "object" ? body as Record<string, unknown> : {};
  if (typeof input.company === "string" && input.company.trim()) {
    return NextResponse.json({ accepted: true }, { status: 202 });
  }

  const senderName = typeof input.name === "string" ? input.name.trim() : "";
  const senderEmail = typeof input.email === "string" ? input.email.trim() : "";
  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";

  if (!senderName || senderName.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) || senderEmail.length > 320
    || subject.length > 200 || message.length < 10 || message.length > 10_000) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Hãy kiểm tra tên, email và nội dung liên hệ." } }, { status: 400 });
  }

  const key = throttleKey(request);
  const now = Date.now();
  const current = submissions.get(key);
  if (current && current.expiresAt > now && current.count >= MAX_SUBMISSIONS) {
    return NextResponse.json({ error: { code: "RATE_LIMITED", message: "Bạn đã gửi quá nhiều tin. Hãy thử lại sau ít phút." } }, {
      status: 429,
      headers: { "Retry-After": String(Math.ceil((current.expiresAt - now) / 1000)) }
    });
  }
  submissions.set(key, {
    count: current && current.expiresAt > now ? current.count + 1 : 1,
    expiresAt: current && current.expiresAt > now ? current.expiresAt : now + WINDOW_MS
  });

  try {
    await supabaseRest("contact_messages", {
      method: "POST",
      body: { sender_name: senderName, sender_email: senderEmail, subject: subject || null, message },
      prefer: "return=minimal"
    });
    return NextResponse.json({ accepted: true }, { status: 201 });
  } catch (error) {
    const result = safeDatabaseError(error);
    return NextResponse.json({ error: { code: result.code, message: result.message } }, { status: result.status });
  }
}
