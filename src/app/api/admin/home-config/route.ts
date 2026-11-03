import { NextResponse } from "next/server";
import { readJsonBody, requireAdminApi } from "@/lib/admin-api";
import { apiErrorResponse, validationResponse } from "@/lib/api-response";
import { revalidateHomeContent } from "@/features/home/server/revalidate";
import { getAdminHomeConfig, StaleHomeConfigError, writeHomeConfig } from "@/features/home/server/home-config";
import { mergeHomeSections, validateHomeSectionInput, validateNavigationList, type HomeSectionConfig, type NavigationItemConfig } from "@/features/home/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const config = await getAdminHomeConfig();
  return NextResponse.json({ data: config }, { headers: { "Cache-Control": "no-store" } });
}

type HomeConfigPatch = {
  sections?: unknown;
  navigation?: unknown;
  expectedSectionsUpdatedAt?: unknown;
  expectedNavigationUpdatedAt?: unknown;
};

export async function PATCH(request: Request) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if ("error" in body) return apiErrorResponse(body.error, { status: 400, code: "INVALID_BODY", message: body.error });
  const payload = body.value as HomeConfigPatch;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return apiErrorResponse("Body không hợp lệ", { status: 400, code: "INVALID_BODY", message: "Nội dung gửi lên phải là một đối tượng JSON." });
  }

  const hasSections = payload.sections !== undefined;
  const hasNavigation = payload.navigation !== undefined;
  if (!hasSections && !hasNavigation) {
    return apiErrorResponse("EMPTY_PATCH", { status: 400, code: "EMPTY_PATCH", message: "Cần có sections hoặc navigation để cập nhật." });
  }

  let sections: HomeSectionConfig[] | undefined;
  if (hasSections) {
    if (!Array.isArray(payload.sections)) return validationResponse({ sections: ["Cần là danh sách cấu hình section."] });
    sections = [];
    const fields: Record<string, string[]> = {};
    payload.sections.forEach((entry, index) => {
      const result = validateHomeSectionInput(entry);
      if (result.fields) {
        for (const [name, messages] of Object.entries(result.fields)) fields[`sections.${index}.${name}`] = messages;
        return;
      }
      sections!.push(result.value);
    });
    if (Object.keys(fields).length > 0) return validationResponse(fields);
  }

  // Navigation targets are validated against the section state that results
  // from this same write, so a menu item can never point at a disabled section.
  let navigation: NavigationItemConfig[] | undefined;
  if (hasNavigation) {
    const projectedSections = mergeHomeSections(sections ?? []);
    const enabledSections = new Set(projectedSections.filter((section) => section.isEnabled).map((section) => section.key));
    const result = validateNavigationList(payload.navigation, { enabledSections });
    if (result.fields) return validationResponse(result.fields);
    navigation = result.value;
  }

  try {
    await writeHomeConfig({
      sections,
      navigation,
      expectedSectionsUpdatedAt: typeof payload.expectedSectionsUpdatedAt === "string" ? payload.expectedSectionsUpdatedAt : undefined,
      expectedNavigationUpdatedAt: typeof payload.expectedNavigationUpdatedAt === "string" ? payload.expectedNavigationUpdatedAt : undefined
    });
  } catch (error) {
    if (error instanceof StaleHomeConfigError) {
      return apiErrorResponse(error, { status: 409, code: "STALE_WRITE", message: "Cấu hình vừa được thay đổi ở nơi khác. Hãy tải lại trước khi lưu." });
    }
    return apiErrorResponse(error);
  }

  revalidateHomeContent();

  const config = await getAdminHomeConfig();
  return NextResponse.json({ data: config }, { headers: { "Cache-Control": "no-store" } });
}
