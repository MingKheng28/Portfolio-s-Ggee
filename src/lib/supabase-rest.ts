import "server-only";

export type SupabaseKeyType = "admin" | "public";

export class SupabaseConfigurationError extends Error {
  constructor(readonly missingSetting: string) {
    super(`Missing Supabase setting: ${missingSetting}`);
    this.name = "SupabaseConfigurationError";
  }
}

export class SupabaseRestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "SupabaseRestError";
  }
}

export function getSupabaseStatus() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const adminKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

  return {
    urlConfigured: Boolean(url),
    adminKeyConfigured: Boolean(adminKey),
    publicKeyConfigured: Boolean(publicKey)
  };
}

export function getSupabaseConfig(keyType: SupabaseKeyType = "admin") {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  if (!url) throw new SupabaseConfigurationError("SUPABASE_URL");

  const key = keyType === "admin"
    ? process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!key) {
    throw new SupabaseConfigurationError(
      keyType === "admin"
        ? "SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)"
        : "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    );
  }

  try {
    return { baseUrl: new URL(url).origin, key };
  } catch {
    throw new SupabaseConfigurationError("NEXT_PUBLIC_SUPABASE_URL (valid URL required)");
  }
}

type SupabaseRestOptions = {
  keyType?: SupabaseKeyType;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  prefer?: string;
  range?: string;
  headers?: HeadersInit;
};

export async function supabaseRest<T>(path: string, options: SupabaseRestOptions = {}) {
  const { baseUrl, key } = getSupabaseConfig(options.keyType ?? "admin");
  const url = new URL(`/rest/v1/${path}`, baseUrl);
  const headers = new Headers({
    apikey: key,
    Accept: "application/json"
  });

  // Current sb_* keys are sent only as apikey. Legacy JWT keys also need the
  // Authorization header to select their anon/service_role Postgres role.
  if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (options.prefer) headers.set("Prefer", options.prefer);
  if (options.range) headers.set("Range", options.range);
  new Headers(options.headers).forEach((value, name) => headers.set(name, value));

  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000)
  });

  const responseText = await response.text();
  let data: T | null = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText) as T;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new SupabaseRestError(response.status, responseText.slice(0, 600));
  }

  const contentRange = response.headers.get("content-range");
  const total = contentRange?.split("/").at(-1);

  return {
    data,
    count: total && total !== "*" ? Number(total) : undefined,
    status: response.status
  };
}

export async function supabaseRpc<T>(name: string, body: Record<string, unknown>) {
  return supabaseRest<T>(`rpc/${encodeURIComponent(name)}`, {
    method: "POST",
    body,
    prefer: "return=representation"
  });
}

export async function supabaseStorageFetch(path: string, init: RequestInit = {}) {
  const { baseUrl, key } = getSupabaseConfig("admin");
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);

  return fetch(new URL(`/storage/v1/${path.replace(/^\/+/, "")}`, baseUrl), {
    ...init,
    headers,
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(20_000)
  });
}

export function getSupabaseAuthUrl(path: string) {
  const { baseUrl } = getSupabaseConfig("public");
  return new URL(`/auth/v1/${path.replace(/^\/+/, "")}`, baseUrl);
}

export function getSupabaseAuthApiKey() {
  return getSupabaseConfig("public").key;
}

export function safeDatabaseError(error: unknown) {
  if (error instanceof SupabaseConfigurationError) {
    return {
      status: 503,
      code: "SUPABASE_NOT_CONFIGURED",
      message: `Thiếu cấu hình ${error.missingSetting}.`
    };
  }

  if (error instanceof SupabaseRestError && error.status === 409) {
    return { status: 409, code: "CONFLICT", message: "Dữ liệu bị trùng hoặc xung đột với một mục khác." };
  }

  if (error instanceof SupabaseRestError && (error.status === 404 || /PGRST20[45]|does not exist|schema cache/i.test(error.message))) {
    return { status: 503, code: "SCHEMA_NOT_READY", message: "Bảng hoặc trường cần thiết chưa được tạo. Hãy kiểm tra các migration của database." };
  }

  if (error instanceof SupabaseRestError && [400, 422].includes(error.status)) {
    return { status: 400, code: "INVALID_DATA", message: "Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường bắt buộc." };
  }

  if (error instanceof SupabaseRestError && [401, 403].includes(error.status)) {
    return { status: 503, code: "SUPABASE_ACCESS_DENIED", message: "Supabase từ chối khóa server. Hãy kiểm tra khóa và quyền truy cập." };
  }

  if (error instanceof SupabaseRestError && error.status === 404) {
    return { status: 404, code: "NOT_FOUND", message: "Không tìm thấy dữ liệu yêu cầu." };
  }

  return { status: 502, code: "SUPABASE_REQUEST_FAILED", message: "Không thể hoàn tất yêu cầu với Supabase." };
}
