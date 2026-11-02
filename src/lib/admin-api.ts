import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminAccess, type AdminPrincipal } from "@/lib/admin-auth";

function originFailure(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin !== new URL(request.url).origin;
}

export async function requireAdminApiUser(request?: Request): Promise<AdminPrincipal | NextResponse> {
  if (request && ["POST", "PATCH", "PUT", "DELETE"].includes(request.method.toUpperCase()) && originFailure(request)) {
    return NextResponse.json({ error: { code: "INVALID_ORIGIN", message: "Yêu cầu không hợp lệ." } }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const access = await getAdminAccess();
  if (access.status === "ok") return access.user;

  const forbidden = access.status === "forbidden";
  return NextResponse.json(
    {
      error: {
        code: forbidden ? "ADMIN_ROLE_REQUIRED" : "UNAUTHENTICATED",
        message: forbidden ? "Tài khoản hiện tại không có quyền quản trị." : "Phiên quản trị đã hết hạn. Hãy đăng nhập lại.",
        requestId: randomUUID()
      }
    },
    { status: forbidden ? 403 : 401, headers: { "Cache-Control": "no-store" } }
  );
}

export async function requireAdminApi(request?: Request) {
  const access = await requireAdminApiUser(request);
  return access instanceof Response ? access : null;
}

export async function readJsonBody(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 100_000) return { error: "Nội dung gửi lên quá lớn." } as const;

  try {
    if (!request.body) return { error: "Nội dung gửi lên không hợp lệ." } as const;
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > 100_000) {
        await reader.cancel();
        return { error: "Nội dung gửi lên quá lớn." } as const;
      }
      chunks.push(value);
    }

    const body = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return { value: JSON.parse(new TextDecoder().decode(body)) as unknown } as const;
  } catch {
    return { error: "Nội dung gửi lên không phải JSON hợp lệ." } as const;
  }
}
