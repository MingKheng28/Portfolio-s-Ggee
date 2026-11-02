export type GroupTranslation = { name: string; description: string };
export type GroupWriteInput = {
  slug: string;
  sortOrder: number;
  isPublic: boolean;
  translations: { vi: GroupTranslation; en: GroupTranslation | null };
};

type Result = { value: Record<string, unknown>; fields: null } | { value: null; fields: Record<string, string[]> };
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseTranslation(value: unknown, prefix: string, errors: Record<string, string[]>, partial: boolean) {
  if (!isObject(value)) {
    errors[prefix] = ["Bản dịch phải là object JSON."];
    return null;
  }
  for (const key of Object.keys(value)) if (key !== "name" && key !== "description") errors[`${prefix}.${key}`] = ["Trường không được hỗ trợ."];
  const result: Record<string, string> = {};
  for (const field of ["name", "description"] as const) {
    if (partial && !Object.hasOwn(value, field)) continue;
    const current = value[field];
    const text = typeof current === "string" ? current.trim() : "";
    if (field === "name" && !text) errors[`${prefix}.name`] = ["Tên nhóm là bắt buộc."];
    if (text.length > (field === "name" ? 160 : 3000)) errors[`${prefix}.${field}`] = [`Tối đa ${field === "name" ? 160 : 3000} ký tự.`];
    result[field] = text;
  }
  return result;
}

export function validateGroupWrite(value: unknown, partial = false): Result {
  const errors: Record<string, string[]> = {};
  if (!isObject(value)) return { value: null, fields: { body: ["Nội dung phải là object JSON."] } };
  const allowed = new Set(["slug", "sortOrder", "isPublic", "translations", "expectedUpdatedAt"]);
  for (const key of Object.keys(value)) if (!allowed.has(key)) errors[key] = ["Trường không được hỗ trợ."];

  const result: Record<string, unknown> = {};
  if (!partial || Object.hasOwn(value, "slug")) {
    const slug = typeof value.slug === "string" ? value.slug.trim() : "";
    if (!slugPattern.test(slug) || slug.length > 120) errors.slug = ["Slug dùng chữ thường, số và dấu gạch nối đơn; tối đa 120 ký tự."];
    result.slug = slug;
  }
  if (!partial || Object.hasOwn(value, "sortOrder")) {
    const order = value.sortOrder === undefined ? NaN : Number(value.sortOrder);
    if (!Number.isInteger(order) || order < 0 || order > 1_000_000) errors.sortOrder = ["Nhập số nguyên từ 0 đến 1.000.000."];
    else result.sortOrder = order;
  }
  if (!partial || Object.hasOwn(value, "isPublic")) {
    if (typeof value.isPublic !== "boolean") errors.isPublic = ["Giá trị phải là true hoặc false."];
    else result.isPublic = value.isPublic;
  }
  if (!partial || Object.hasOwn(value, "translations")) {
    if (!isObject(value.translations)) errors.translations = ["Cần object chứa bản dịch."];
    else {
      const translations = value.translations as Record<string, unknown>;
      const mapped: Record<string, unknown> = {};
      for (const locale of Object.keys(translations)) if (locale !== "vi" && locale !== "en") errors[`translations.${locale}`] = ["Locale chỉ nhận vi hoặc en."];
      if (!partial || Object.hasOwn(translations, "vi")) mapped.vi = parseTranslation(translations.vi, "translations.vi", errors, partial);
      if (Object.hasOwn(translations, "en")) mapped.en = translations.en === null ? null : parseTranslation(translations.en, "translations.en", errors, partial);
      else if (!partial) mapped.en = null;
      result.translations = mapped;
    }
  }

  if (Object.keys(errors).length) return { value: null, fields: errors };
  return { value: result, fields: null };
}

export function mergeGroupPatch(current: Record<string, unknown>, patch: Record<string, unknown>) {
  const merged = { ...current, ...patch };
  if (isObject(patch.translations)) {
    const currentTranslations = isObject(current.translations) ? current.translations : {};
    const next = { ...currentTranslations, ...patch.translations } as Record<string, unknown>;
    for (const locale of ["vi", "en"]) {
      if (isObject(patch.translations[locale])) {
        next[locale] = {
          ...(isObject(currentTranslations[locale]) ? currentTranslations[locale] : {}),
          ...patch.translations[locale]
        };
      }
    }
    merged.translations = next;
  }
  return merged;
}

export function validGroupUpdatedAt(value: unknown) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}
