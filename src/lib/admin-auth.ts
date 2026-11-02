import "server-only";

import { createCipheriv, createDecipheriv, createHash, timingSafeEqual, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "portfolio_admin_session";
const SESSION_COOKIE_TTL = 60 * 60 * 8;

type EnvironmentAdminSession = {
  kind: "environment-admin";
  username: string;
  credentialFingerprint: string;
  expiresAt: number;
};

export type AdminPrincipal = {
  /** Stable server-side identity label; it is never accepted from request data. */
  id: string;
  username: string;
  email: null;
};

export type AdminAccessResult =
  | { status: "ok"; user: AdminPrincipal }
  | { status: "unauthenticated" | "forbidden" };

export type AdminAuthResult =
  | { ok: true; value: string; maxAge: number; user: AdminPrincipal }
  | { ok: false; status: 401 | 503; code: string; message: string };

function getEncryptionKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters.");
  return createHash("sha256").update(secret).digest();
}

function fingerprint(username: string, password: string) {
  return createHash("sha256").update(`${username}\0${password}`).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

function encodeSession(session: EnvironmentAdminSession) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

function decodeSession(value: string | undefined): EnvironmentAdminSession | null {
  if (!value) return null;
  try {
    const [ivValue, tagValue, encryptedValue, ...rest] = value.split(".");
    if (rest.length || !ivValue || !tagValue || !encryptedValue) return null;
    const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), Buffer.from(ivValue, "base64url"));
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    const json = Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, "base64url")),
      decipher.final()
    ]).toString("utf8");
    const payload = JSON.parse(json) as Record<string, unknown>;
    if (payload.kind !== "environment-admin" || typeof payload.username !== "string"
      || typeof payload.credentialFingerprint !== "string" || !Number.isSafeInteger(payload.expiresAt)) return null;
    return payload as unknown as EnvironmentAdminSession;
  } catch {
    return null;
  }
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge
  };
}

function configuredCredentials() {
  const username = process.env.ADMIN_USER?.trim();
  const password = process.env.ADMIN_PASSWORD;
  return username && username.length <= 200 && password ? { username, password } : null;
}

function principal(username: string): AdminPrincipal {
  return { id: `environment-admin:${username}`, username, email: null };
}

function createAdminSession(username: string, password: string) {
  return {
    value: encodeSession({
      kind: "environment-admin",
      username,
      credentialFingerprint: fingerprint(username, password),
      expiresAt: Math.floor(Date.now() / 1000) + SESSION_COOKIE_TTL
    }),
    maxAge: SESSION_COOKIE_TTL
  };
}

export function clearAdminSessionCookie() {
  return { value: "", ...cookieOptions(0) };
}

async function readAdminAccess(): Promise<AdminAccessResult> {
  try {
    const credentials = configuredCredentials();
    if (!credentials) return { status: "unauthenticated" };
    const cookieStore = await cookies();
    const session = decodeSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
    if (!session || session.expiresAt <= Math.floor(Date.now() / 1000)) return { status: "unauthenticated" };
    const configuredFingerprint = fingerprint(credentials.username, credentials.password);
    if (!safeEqual(session.username, credentials.username)
      || !safeEqual(session.credentialFingerprint, configuredFingerprint)) {
      return { status: "unauthenticated" };
    }
    return { status: "ok", user: principal(credentials.username) };
  } catch {
    return { status: "unauthenticated" };
  }
}

export async function hasAdminSession() {
  return (await readAdminAccess()).status === "ok";
}

export async function getAdminAccess() {
  return readAdminAccess();
}

export async function authenticateAdmin(username: string, password: string): Promise<AdminAuthResult> {
  const credentials = configuredCredentials();
  if (!credentials) {
    return { ok: false, status: 503, code: "AUTH_NOT_CONFIGURED", message: "Cần cấu hình ADMIN_USER và ADMIN_PASSWORD ở server." };
  }

  const usernameMatches = safeEqual(username.trim(), credentials.username);
  const passwordMatches = safeEqual(password, credentials.password);
  if (!usernameMatches || !passwordMatches) {
    return { ok: false, status: 401, code: "INVALID_CREDENTIALS", message: "Tên đăng nhập hoặc mật khẩu không đúng." };
  }

  try {
    const cookie = createAdminSession(credentials.username, credentials.password);
    return { ok: true, value: cookie.value, maxAge: cookie.maxAge, user: principal(credentials.username) };
  } catch {
    return { ok: false, status: 503, code: "AUTH_NOT_CONFIGURED", message: "Cần cấu hình AUTH_SECRET tối thiểu 32 ký tự." };
  }
}

export async function signOutAdmin() {
  // Credential-based sessions have no upstream token to revoke. Clearing the encrypted
  // HttpOnly cookie ends the session; changing either credential invalidates old cookies.
}

export function adminSessionCookieOptions(maxAge: number) {
  return cookieOptions(maxAge);
}
