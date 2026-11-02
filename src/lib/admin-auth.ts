import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import {
  getSupabaseAuthApiKey,
  getSupabaseAuthUrl,
  SupabaseConfigurationError
} from "@/lib/supabase-rest";

export const ADMIN_SESSION_COOKIE = "portfolio_admin_session";
const SESSION_COOKIE_TTL = 60 * 60 * 24 * 30;
const REFRESH_EARLY_SECONDS = 60;

export type SupabaseAdminUser = {
  id: string;
  email?: string;
  app_metadata?: Record<string, unknown>;
};

export type SupabaseAdminSession = {
  accessToken?: string;
  refreshToken?: string;
  expiresAt: number;
  authType?: "environment" | "supabase";
};

export type AdminPrincipal = {
  id: string;
  email: string | null;
};

export type AdminAccessResult =
  | { status: "ok"; user: AdminPrincipal }
  | { status: "unauthenticated" | "forbidden" };

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  expires_at?: number;
  user?: SupabaseAdminUser;
};

export type AdminAuthResult =
  | { ok: true; value: string; maxAge: number; user: AdminPrincipal }
  | { ok: false; status: 401 | 403 | 503; code: string; message: string };

function getEncryptionKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new SupabaseConfigurationError("AUTH_SECRET (at least 32 characters)");
  return createHash("sha256").update(secret).digest();
}

function encodeSession(session: SupabaseAdminSession) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString("base64url")).join(".");
}

function decodeSession(value: string | undefined): SupabaseAdminSession | null {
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
    const payload = JSON.parse(json) as Partial<SupabaseAdminSession>;
    if (!Number.isSafeInteger(payload.expiresAt)) return null;
    if (payload.authType === "environment") return payload as SupabaseAdminSession;
    if (typeof payload.accessToken !== "string" || typeof payload.refreshToken !== "string") return null;
    return { ...payload, authType: "supabase" } as SupabaseAdminSession;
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

export function createAdminSession(session: SupabaseAdminSession) {
  return {
    value: encodeSession(session),
    maxAge: session.authType === "environment" ? 60 * 60 * 8 : SESSION_COOKIE_TTL
  };
}

export function clearAdminSessionCookie() {
  return { value: "", ...cookieOptions(0) };
}

async function fetchSupabaseUser(accessToken: string) {
  const response = await fetch(getSupabaseAuthUrl("user"), {
    headers: {
      apikey: getSupabaseAuthApiKey(),
      Authorization: `Bearer ${accessToken}`
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000)
  });
  if (!response.ok) return null;
  return await response.json() as SupabaseAdminUser;
}

async function refreshSupabaseSession(refreshToken: string) {
  const response = await fetch(getSupabaseAuthUrl("token?grant_type=refresh_token"), {
    method: "POST",
    headers: {
      apikey: getSupabaseAuthApiKey(),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000)
  });
  if (!response.ok) return null;
  return await response.json() as TokenResponse;
}

function isAdminUser(user: SupabaseAdminUser) {
  const metadata = user.app_metadata;
  const roles = Array.isArray(metadata?.roles) ? metadata.roles : [];
  return metadata?.role === "admin" || roles.includes("admin");
}

async function writeRefreshedCookie(session: SupabaseAdminSession) {
  try {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, encodeSession(session), cookieOptions(SESSION_COOKIE_TTL));
  } catch {
    // Server components are read-only; API routes refresh and write the cookie.
  }
}

async function readAdminAccess(allowRefresh: boolean): Promise<AdminAccessResult> {
  try {
    const cookieStore = await cookies();
    let session = decodeSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
    if (!session) return { status: "unauthenticated" };

    if (session.authType === "environment") {
      const configured = process.env.ADMIN_USER && process.env.ADMIN_PASSWORD;
      if (!configured || session.expiresAt <= Math.floor(Date.now() / 1000)) return { status: "unauthenticated" };
      return { status: "ok", user: { id: "environment-admin", email: null } };
    }

    let user: SupabaseAdminUser | null = null;
    if (allowRefresh && session.refreshToken && session.expiresAt <= Math.floor(Date.now() / 1000) + REFRESH_EARLY_SECONDS) {
      const renewed = await refreshSupabaseSession(session.refreshToken);
      if (renewed?.access_token && renewed.refresh_token) {
        session = {
          accessToken: renewed.access_token,
          refreshToken: renewed.refresh_token,
          expiresAt: renewed.expires_at ?? Math.floor(Date.now() / 1000) + (renewed.expires_in ?? 3600)
        };
        user = renewed.user ?? null;
        await writeRefreshedCookie(session);
      }
    }

    if (!user && session.accessToken && session.expiresAt > Math.floor(Date.now() / 1000)) {
      user = await fetchSupabaseUser(session.accessToken);
    }
    if (!user) return { status: "unauthenticated" };
    if (!isAdminUser(user)) return { status: "forbidden" };
    return { status: "ok", user: { id: user.id, email: user.email ?? null } };
  } catch {
    return { status: "unauthenticated" };
  }
}

export async function hasAdminSession() {
  return (await readAdminAccess(false)).status === "ok";
}

export async function getAdminAccess() {
  return readAdminAccess(true);
}

function constantTimeEqual(value: string, expected: string) {
  const left = Buffer.from(value);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function signInWithEnvironmentCredentials(username: string, password: string): AdminAuthResult | null {
  const expectedUsername = process.env.ADMIN_USER;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedUsername && !expectedPassword) return null;
  if (!expectedUsername || !expectedPassword) {
    return { ok: false, status: 503, code: "ADMIN_NOT_CONFIGURED", message: "Cần cấu hình ADMIN_USER và ADMIN_PASSWORD trong .env." };
  }

  const usernameMatches = constantTimeEqual(username, expectedUsername);
  const passwordMatches = constantTimeEqual(password, expectedPassword);
  if (!usernameMatches || !passwordMatches) {
    return { ok: false, status: 401, code: "INVALID_CREDENTIALS", message: "Tên đăng nhập hoặc mật khẩu không đúng." };
  }

  try {
    const maxAge = 60 * 60 * 8;
    const session = createAdminSession({
      authType: "environment",
      expiresAt: Math.floor(Date.now() / 1000) + maxAge
    });
    return { ok: true, value: session.value, maxAge: session.maxAge, user: { id: "environment-admin", email: null } };
  } catch {
    return { ok: false, status: 503, code: "AUTH_NOT_CONFIGURED", message: "Cần cấu hình AUTH_SECRET tối thiểu 32 ký tự." };
  }
}

export async function authenticateAdmin(username: string, password: string): Promise<AdminAuthResult> {
  const environmentResult = signInWithEnvironmentCredentials(username, password);
  if (environmentResult) return environmentResult;
  return signInAdmin(username, password);
}

export async function signInAdmin(email: string, password: string): Promise<AdminAuthResult> {
  let response: Response;
  try {
    response = await fetch(getSupabaseAuthUrl("token?grant_type=password"), {
      method: "POST",
      headers: {
        apikey: getSupabaseAuthApiKey(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email: email.trim(), password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000)
    });
  } catch {
    return { ok: false, status: 503, code: "AUTH_UNAVAILABLE", message: "Không thể kết nối dịch vụ đăng nhập." };
  }

  if (response.status === 400 || response.status === 401) {
    return { ok: false, status: 401, code: "INVALID_CREDENTIALS", message: "Email hoặc mật khẩu không đúng." };
  }
  if (!response.ok) {
    return { ok: false, status: 503, code: "AUTH_UNAVAILABLE", message: "Dịch vụ đăng nhập chưa sẵn sàng." };
  }

  const payload = await response.json() as TokenResponse;
  if (!payload.access_token || !payload.refresh_token || !payload.user) {
    return { ok: false, status: 503, code: "INVALID_AUTH_RESPONSE", message: "Dịch vụ đăng nhập trả về phiên không hợp lệ." };
  }
  if (!isAdminUser(payload.user)) {
    return { ok: false, status: 403, code: "ADMIN_ROLE_REQUIRED", message: "Tài khoản này chưa được cấp quyền quản trị." };
  }

  try {
    const session = {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
      expiresAt: payload.expires_at ?? Math.floor(Date.now() / 1000) + (payload.expires_in ?? 3600)
    };
    const cookie = createAdminSession(session);
    return {
      ok: true,
      value: cookie.value,
      maxAge: cookie.maxAge,
      user: { id: payload.user.id, email: payload.user.email ?? null }
    };
  } catch {
    return { ok: false, status: 503, code: "AUTH_NOT_CONFIGURED", message: "Cần cấu hình AUTH_SECRET tối thiểu 32 ký tự." };
  }
}

export async function signOutAdmin() {
  try {
    const cookieStore = await cookies();
    const session = decodeSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
    if (session?.authType !== "environment" && session?.accessToken) {
      await fetch(getSupabaseAuthUrl("logout?scope=local"), {
        method: "POST",
        headers: {
          apikey: getSupabaseAuthApiKey(),
          Authorization: `Bearer ${session.accessToken}`
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5_000)
      });
    }
  } catch {
    // Always clear the local encrypted cookie, even when Auth is unreachable.
  }
}

export function adminSessionCookieOptions(maxAge: number) {
  return cookieOptions(maxAge);
}

export function adminAuthConfigurationError(error: unknown) {
  if (error instanceof SupabaseConfigurationError) return error.missingSetting;
  return null;
}
