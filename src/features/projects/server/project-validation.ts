import type { ProjectItemType } from "@/features/projects/model";

export type ProjectTranslationInput = {
  title: string;
  subtitle: string | null;
  summary: string;
  description: string;
  challenge: string;
  approach: string;
  outcome: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type ProjectWriteInput = {
  slug: string;
  itemType: ProjectItemType;
  groupId: string | null;
  clientName: string | null;
  role: string | null;
  year: number | null;
  projectUrl: string | null;
  repositoryUrl: string | null;
  coverAssetId: string | null;
  featured: boolean;
  sortOrder: number;
  translations: { vi: ProjectTranslationInput; en: ProjectTranslationInput | null };
  artwork: {
    medium: string | null;
    technique: string | null;
    support: string | null;
    widthCm: number | null;
    heightCm: number | null;
    seriesName: string | null;
    createdYear: number | null;
    orientation: "portrait" | "landscape" | "square" | null;
    rightsNote: string | null;
  } | null;
  skills: string[];
};

type ValidationResult<T> = { value: T; fields: null } | { value: null; fields: Record<string, string[]> };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const translationFields = new Set([
  "title", "subtitle", "summary", "description", "challenge", "approach", "outcome", "seoTitle", "seoDescription"
]);
const projectFields = new Set([
  "slug", "itemType", "groupId", "clientName", "role", "year", "projectUrl", "repositoryUrl",
  "coverAssetId", "featured", "sortOrder", "translations", "artwork", "skills"
]);
const textLimits: Record<string, number> = {
  title: 200, subtitle: 240, summary: 5000, description: 20000, challenge: 12000,
  approach: 12000, outcome: 12000, seoTitle: 160, seoDescription: 320
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function addFieldError(errors: Record<string, string[]>, field: string, message: string) {
  errors[field] ??= [];
  errors[field].push(message);
}

function readNullableText(value: unknown, field: string, maxLength: number, errors: Record<string, string[]>) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    addFieldError(errors, field, "Giá trị phải là văn bản.");
    return null;
  }
  const normalized = value.trim();
  if (normalized.length > maxLength) addFieldError(errors, field, `Tối đa ${maxLength} ký tự.`);
  return normalized || null;
}

function readRequiredText(value: unknown, field: string, maxLength: number, errors: Record<string, string[]>, required: boolean) {
  const normalized = readNullableText(value, field, maxLength, errors);
  if (required && !normalized) addFieldError(errors, field, "Trường này không được để trống.");
  return normalized ?? "";
}

function parseTranslation(value: unknown, prefix: string, errors: Record<string, string[]>, required: boolean, partial = false): ProjectTranslationInput | null {
  if (!isObject(value)) {
    addFieldError(errors, prefix, "Bản dịch phải là một đối tượng.");
    return null;
  }
  Object.keys(value).forEach((key) => {
    if (!translationFields.has(key)) addFieldError(errors, `${prefix}.${key}`, "Trường không được hỗ trợ.");
  });
  const result: Record<string, unknown> = {};
  const shouldRead = (key: string) => !partial || Object.hasOwn(value, key);
  if (shouldRead("title")) result.title = readRequiredText(value.title, `${prefix}.title`, textLimits.title, errors, required);
  if (shouldRead("subtitle")) result.subtitle = readNullableText(value.subtitle, `${prefix}.subtitle`, textLimits.subtitle, errors);
  if (shouldRead("summary")) result.summary = readRequiredText(value.summary, `${prefix}.summary`, textLimits.summary, errors, required);
  if (shouldRead("description")) result.description = readRequiredText(value.description, `${prefix}.description`, textLimits.description, errors, false);
  if (shouldRead("challenge")) result.challenge = readRequiredText(value.challenge, `${prefix}.challenge`, textLimits.challenge, errors, false);
  if (shouldRead("approach")) result.approach = readRequiredText(value.approach, `${prefix}.approach`, textLimits.approach, errors, false);
  if (shouldRead("outcome")) result.outcome = readRequiredText(value.outcome, `${prefix}.outcome`, textLimits.outcome, errors, false);
  if (shouldRead("seoTitle")) result.seoTitle = readNullableText(value.seoTitle, `${prefix}.seoTitle`, textLimits.seoTitle, errors);
  if (shouldRead("seoDescription")) result.seoDescription = readNullableText(value.seoDescription, `${prefix}.seoDescription`, textLimits.seoDescription, errors);
  return result as ProjectTranslationInput;
}

function nullableUuid(value: unknown, field: string, errors: Record<string, string[]>, required: boolean) {
  if (value === undefined && !required) return null;
  if (value === null || value === "") {
    if (required) addFieldError(errors, field, "Trường này không được để trống.");
    return null;
  }
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    addFieldError(errors, field, "ID không hợp lệ.");
    return null;
  }
  return value;
}

function nullableNumber(value: unknown, field: string, errors: Record<string, string[]>, min: number, max: number, integer = false) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max || (integer && !Number.isInteger(parsed))) {
    addFieldError(errors, field, integer ? `Nhập số nguyên từ ${min} đến ${max}.` : `Nhập số từ ${min} đến ${max}.`);
    return null;
  }
  return parsed;
}

function parseUrl(value: unknown, field: string, errors: Record<string, string[]>) {
  const text = readNullableText(value, field, 2048, errors);
  if (!text) return null;
  try {
    if (new URL(text).protocol !== "https:") throw new Error("https required");
    return text;
  } catch {
    addFieldError(errors, field, "Đường dẫn phải là URL HTTPS hợp lệ.");
    return null;
  }
}

export function validateProjectWrite(value: unknown, options: { partial?: boolean } = {}): ValidationResult<Partial<ProjectWriteInput>> {
  const errors: Record<string, string[]> = {};
  if (!isObject(value)) return { value: null, fields: { body: ["Nội dung phải là object JSON."] } };

  Object.keys(value).forEach((key) => {
    if (key === "status" || key === "publishedAt" || key === "id" || key === "updatedAt" || key === "createdAt") {
      addFieldError(errors, key, "Trạng thái và audit fields chỉ được sửa bằng API chuyên biệt.");
    } else if (!projectFields.has(key) && key !== "expectedUpdatedAt") {
      addFieldError(errors, key, "Trường không được hỗ trợ.");
    }
  });

  const partial = options.partial === true;
  const result: Partial<ProjectWriteInput> = {};
  const requiredOrMissing = (key: keyof ProjectWriteInput) => !partial || Object.hasOwn(value, key);

  if (requiredOrMissing("slug")) {
    const slug = readRequiredText(value.slug, "slug", 120, errors, true);
    if (slug && !slugPattern.test(slug)) addFieldError(errors, "slug", "Slug dùng chữ thường, số và dấu gạch nối đơn.");
    result.slug = slug;
  }
  if (requiredOrMissing("itemType")) {
    if (value.itemType !== "project" && value.itemType !== "product") addFieldError(errors, "itemType", "Loại mục phải là project hoặc product.");
    else result.itemType = value.itemType;
  }
  for (const key of ["groupId", "coverAssetId"] as const) {
    if (requiredOrMissing(key)) result[key] = nullableUuid(value[key], key, errors, false);
  }
  for (const key of ["clientName", "role"] as const) {
    if (requiredOrMissing(key)) result[key] = readNullableText(value[key], key, 160, errors);
  }
  if (requiredOrMissing("year")) result.year = nullableNumber(value.year, "year", errors, 1990, 2100, true);
  for (const key of ["projectUrl", "repositoryUrl"] as const) {
    if (requiredOrMissing(key)) result[key] = parseUrl(value[key], key, errors);
  }
  if (requiredOrMissing("featured")) {
    if (typeof value.featured !== "boolean") addFieldError(errors, "featured", "Giá trị phải là true hoặc false.");
    else result.featured = value.featured;
  }
  if (requiredOrMissing("sortOrder")) {
    const order = value.sortOrder === undefined ? NaN : Number(value.sortOrder);
    if (!Number.isInteger(order) || order < 0 || order > 1_000_000) addFieldError(errors, "sortOrder", "Nhập số nguyên từ 0 đến 1.000.000.");
    else result.sortOrder = order;
  }

  if (requiredOrMissing("translations")) {
    if (!isObject(value.translations)) addFieldError(errors, "translations", "Cần một object bản dịch.");
    else {
      Object.keys(value.translations).forEach((locale) => {
        if (locale !== "vi" && locale !== "en") addFieldError(errors, `translations.${locale}`, "Locale chỉ nhận vi hoặc en.");
      });
      const translations = value.translations as Record<string, unknown>;
      const parsed: Record<string, ProjectTranslationInput | null> = {};
      if (Object.hasOwn(translations, "vi") || !partial) {
        parsed.vi = parseTranslation(translations.vi, "translations.vi", errors, !partial, partial);
      }
      if (Object.hasOwn(translations, "en")) {
        parsed.en = translations.en === null ? null : parseTranslation(translations.en, "translations.en", errors, !partial, partial);
      } else if (!partial) {
        parsed.en = null;
      }
      if (!Object.keys(parsed).length) addFieldError(errors, "translations", "Cần cung cấp ít nhất một bản dịch.");
      result.translations = parsed as ProjectWriteInput["translations"];
    }
  }

  if (requiredOrMissing("artwork")) {
    if (value.artwork === null) result.artwork = null;
    else if (!isObject(value.artwork)) addFieldError(errors, "artwork", "Artwork phải là object hoặc null.");
    else {
      const artwork = value.artwork;
      const allowed = new Set(["medium", "technique", "support", "widthCm", "heightCm", "seriesName", "createdYear", "orientation", "rightsNote"]);
      Object.keys(artwork).forEach((key) => {
        if (key === "rightsStatus" || key === "rightsApprovedBy" || key === "rightsApprovedAt") {
          addFieldError(errors, `artwork.${key}`, "Quyền công bố chỉ sửa qua bước xác nhận riêng.");
        } else if (!allowed.has(key)) addFieldError(errors, `artwork.${key}`, "Trường không được hỗ trợ.");
      });
      const orientation = artwork.orientation;
      if (orientation !== undefined && orientation !== null && orientation !== "portrait" && orientation !== "landscape" && orientation !== "square") {
        addFieldError(errors, "artwork.orientation", "Hướng tranh không hợp lệ.");
      }
      const artworkResult: Record<string, unknown> = {};
      const shouldReadArtwork = (key: string) => !partial || Object.hasOwn(artwork, key);
      if (shouldReadArtwork("medium")) artworkResult.medium = readNullableText(artwork.medium, "artwork.medium", 160, errors);
      if (shouldReadArtwork("technique")) artworkResult.technique = readNullableText(artwork.technique, "artwork.technique", 200, errors);
      if (shouldReadArtwork("support")) artworkResult.support = readNullableText(artwork.support, "artwork.support", 160, errors);
      if (shouldReadArtwork("widthCm")) artworkResult.widthCm = nullableNumber(artwork.widthCm, "artwork.widthCm", errors, 0.01, 10000);
      if (shouldReadArtwork("heightCm")) artworkResult.heightCm = nullableNumber(artwork.heightCm, "artwork.heightCm", errors, 0.01, 10000);
      if (shouldReadArtwork("seriesName")) artworkResult.seriesName = readNullableText(artwork.seriesName, "artwork.seriesName", 200, errors);
      if (shouldReadArtwork("createdYear")) artworkResult.createdYear = nullableNumber(artwork.createdYear, "artwork.createdYear", errors, 1000, 2100, true);
      if (shouldReadArtwork("orientation")) artworkResult.orientation = orientation === "portrait" || orientation === "landscape" || orientation === "square" ? orientation : null;
      if (shouldReadArtwork("rightsNote")) artworkResult.rightsNote = readNullableText(artwork.rightsNote, "artwork.rightsNote", 2000, errors);
      result.artwork = artworkResult as ProjectWriteInput["artwork"];
    }
  }

  if (requiredOrMissing("skills")) {
    if (value.skills === undefined && partial) {
      // Leave an omitted array untouched during PATCH.
    } else if (!Array.isArray(value.skills) || value.skills.length > 30) {
      addFieldError(errors, "skills", "skills phải là danh sách tối đa 30 ID.");
    } else {
      result.skills = value.skills.filter((skill): skill is string => typeof skill === "string" && uuidPattern.test(skill));
      if (result.skills.length !== value.skills.length) addFieldError(errors, "skills", "Có ID kỹ năng không hợp lệ.");
    }
  }

  if (Object.keys(errors).length) return { value: null, fields: errors };
  return { value: result, fields: null };
}

export function mergeProjectPatch(current: Record<string, unknown>, patch: Record<string, unknown>) {
  const merged: Record<string, unknown> = { ...current, ...patch };
  if (Object.hasOwn(patch, "translations")) {
    const currentTranslations = (current.translations ?? {}) as Record<string, unknown>;
    const patchTranslations = isObject(patch.translations) ? patch.translations : {};
    const nextTranslations = { ...currentTranslations, ...patchTranslations } as Record<string, unknown>;
    for (const locale of ["vi", "en"]) {
      if (Object.hasOwn(patchTranslations, locale) && isObject(patchTranslations[locale])) {
        nextTranslations[locale] = {
          ...(isObject(currentTranslations[locale]) ? currentTranslations[locale] as Record<string, unknown> : {}),
          ...(patchTranslations[locale] as Record<string, unknown>)
        };
      }
    }
    merged.translations = nextTranslations;
  }
  if (Object.hasOwn(patch, "artwork") && isObject(patch.artwork)) {
    merged.artwork = {
      ...(isObject(current.artwork) ? current.artwork : {}),
      ...patch.artwork
    };
  }
  if (Object.hasOwn(patch, "artwork") && patch.artwork === null) merged.artwork = null;
  return merged;
}

export function validateExpectedUpdatedAt(value: unknown) {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return false;
  return true;
}
