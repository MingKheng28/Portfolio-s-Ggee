/**
 * Pure configuration contract for the Home story flow. This module is shared by
 * the Home Server Components, the admin/public API routes and the tests, so it
 * must stay free of server-only imports, database access and runtime imports
 * outside this file.
 */

export const homeSectionKeys = [
  "hero",
  "about",
  "projects",
  "capabilities",
  "services",
  "process",
  "experience",
  "certificates",
  "faq",
  "visual-interlude",
  "contact"
] as const;

export type HomeSectionKey = (typeof homeSectionKeys)[number];

export type HomeSectionConfig = {
  key: HomeSectionKey;
  sortOrder: number;
  isEnabled: boolean;
};

export type HomeSectionRow = HomeSectionConfig & { updatedAt?: string };

/** Sections the admin may toggle or reorder; hero and contact stay pinned. */
export const pinnedHomeSections: ReadonlySet<HomeSectionKey> = new Set(["hero", "contact"]);

/** Default order mirrors the Home assembly that predates the config table. */
export const defaultHomeSections: readonly HomeSectionConfig[] = [
  { key: "hero", sortOrder: 0, isEnabled: true },
  { key: "about", sortOrder: 1, isEnabled: true },
  { key: "projects", sortOrder: 2, isEnabled: true },
  { key: "capabilities", sortOrder: 3, isEnabled: true },
  { key: "services", sortOrder: 4, isEnabled: true },
  { key: "process", sortOrder: 5, isEnabled: true },
  { key: "experience", sortOrder: 6, isEnabled: true },
  { key: "certificates", sortOrder: 7, isEnabled: true },
  { key: "faq", sortOrder: 8, isEnabled: true },
  { key: "visual-interlude", sortOrder: 9, isEnabled: true },
  { key: "contact", sortOrder: 10, isEnabled: true }
];

/** Anchor ids that actually exist on the Home page and can receive a nav target. */
export const homeSectionAnchors = {
  hero: "top",
  about: "about",
  projects: "projects",
  capabilities: "capabilities",
  services: "services",
  process: "process",
  experience: "experience",
  certificates: "certificates",
  faq: "faq",
  contact: "contact"
} as const satisfies Record<Exclude<HomeSectionKey, "visual-interlude">, string>;

export const navTargetableSections = Object.keys(homeSectionAnchors) as Array<keyof typeof homeSectionAnchors>;

export type NavTargetType = "section" | "route";

export type NavigationItemConfig = {
  key: string;
  label: string;
  targetType: NavTargetType;
  targetValue: string;
  sortOrder: number;
  isEnabled: boolean;
};

export type NavigationItemRow = NavigationItemConfig & { updatedAt?: string };

/** Internal routes a header item may point at; everything else is rejected. */
export const navRouteAllowlist = ["/", "/projects", "/en/projects"] as const;

export const navKeyPattern = /^[a-z0-9-]{1,40}$/;
export const maxNavigationItems = 8;

/** Seeded to the menu that used to be hard-coded in PortfolioNavigation. */
export const defaultNavigation: readonly NavigationItemConfig[] = [
  { key: "home", label: "Home", targetType: "section", targetValue: "hero", sortOrder: 0, isEnabled: true },
  { key: "about", label: "About", targetType: "section", targetValue: "about", sortOrder: 1, isEnabled: true },
  { key: "work", label: "Work", targetType: "route", targetValue: "/projects", sortOrder: 2, isEnabled: true },
  { key: "contact", label: "Contact", targetType: "section", targetValue: "contact", sortOrder: 3, isEnabled: true }
];

export type PublicNavigationItem = {
  key: string;
  label: string;
  targetType: NavTargetType;
  /** "#anchor" for section targets, the route path for route targets. */
  href: string;
};

type ValidationResult<T> = { value: T; fields: null } | { value: null; fields: Record<string, string[]> };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonNegativeInt(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function readBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/**
 * Merges stored rows over the defaults, drops unknown keys and produces the
 * render order: hero pinned first, contact pinned last, the middle sections
 * sorted by sort_order with the section key as a stable tie-breaker.
 */
export function mergeHomeSections(rows: readonly unknown[] | null | undefined): HomeSectionConfig[] {
  const byKey = new Map<HomeSectionKey, HomeSectionConfig>();
  for (const row of rows ?? []) {
    if (!isObject(row)) continue;
    const key = row.key;
    if (typeof key !== "string" || !homeSectionKeys.includes(key as HomeSectionKey)) continue;
    const sortOrder = readNonNegativeInt(row.sortOrder) ?? readNonNegativeInt(row.sort_order);
    const isEnabled = readBoolean(row.isEnabled) ?? readBoolean(row.is_enabled);
    byKey.set(key as HomeSectionKey, {
      key: key as HomeSectionKey,
      sortOrder: sortOrder ?? defaultHomeSections.find((section) => section.key === key)!.sortOrder,
      isEnabled: isEnabled ?? defaultHomeSections.find((section) => section.key === key)!.isEnabled
    });
  }

  const merged = defaultHomeSections.map((section) => byKey.get(section.key) ?? section);
  // hero and contact are structural: always rendered, always at their end.
  return merged
    .map((section) => (pinnedHomeSections.has(section.key) ? { ...section, isEnabled: true } : section))
    .sort((left, right) => left.sortOrder - right.sortOrder || left.key.localeCompare(right.key));
}

/**
 * Orders sections for rendering: the config decides order/visibility of the
 * middle of the story while hero stays the opening and contact the closing.
 * Disabled sections are dropped — this is the public Home render order.
 */
export function orderHomeSections(rows: readonly unknown[] | null | undefined): HomeSectionConfig[] {
  const sections = mergeHomeSections(rows).filter((section) => section.isEnabled);
  const hero = sections.find((section) => section.key === "hero")!;
  const contact = sections.find((section) => section.key === "contact")!;
  const middle = sections.filter((section) => section.key !== "hero" && section.key !== "contact");
  return [hero, ...middle, contact];
}

/**
 * Admin display order: hero first and contact last, but disabled sections
 * stay visible in the list so they can be re-enabled instead of vanishing
 * from the editor the moment they are toggled off.
 */
export function adminHomeSectionsOrder(rows: readonly unknown[] | null | undefined): HomeSectionConfig[] {
  const sections = mergeHomeSections(rows);
  const hero = sections.find((section) => section.key === "hero")!;
  const contact = sections.find((section) => section.key === "contact")!;
  const middle = sections.filter((section) => section.key !== "hero" && section.key !== "contact");
  return [hero, ...middle, contact];
}

export function validateHomeSectionInput(raw: unknown): ValidationResult<HomeSectionConfig> {
  if (!isObject(raw)) return { value: null, fields: { sections: ["Cần là một đối tượng cấu hình section."] } };
  const key = raw.key;
  if (typeof key !== "string" || !homeSectionKeys.includes(key as HomeSectionKey)) {
    return { value: null, fields: { key: ["Section không nằm trong danh sách cho phép."] } };
  }
  const sortOrder = readNonNegativeInt(raw.sortOrder);
  if (sortOrder === null) return { value: null, fields: { sortOrder: ["Thứ tự phải là số nguyên không âm."] } };
  const isEnabled = readBoolean(raw.isEnabled);
  if (isEnabled === null) return { value: null, fields: { isEnabled: ["Trạng thái hiển thị phải là bật hoặc tắt."] } };
  if (pinnedHomeSections.has(key as HomeSectionKey) && !isEnabled) {
    return { value: null, fields: { isEnabled: ["Section mở đầu và kết thúc của Home không thể tắt."] } };
  }
  return {
    value: { key: key as HomeSectionKey, sortOrder, isEnabled },
    fields: null
  };
}

export function validateNavigationInput(raw: unknown, options: { enabledSections?: ReadonlySet<string> } = {}): ValidationResult<NavigationItemConfig> {
  if (!isObject(raw)) return { value: null, fields: { navigation: ["Cần là một đối tượng cấu hình menu."] } };
  const fields: Record<string, string[]> = {};
  const key = typeof raw.key === "string" ? raw.key : "";
  if (!navKeyPattern.test(key)) fields.key = ["Khóa menu chỉ gồm chữ thường, số và dấu gạch, tối đa 40 ký tự."];
  const label = typeof raw.label === "string" ? raw.label.trim() : "";
  if (!label || label.length > 60) fields.label = ["Nhãn menu cần 1–60 ký tự."];
  const targetType = raw.targetType === "section" || raw.targetType === "route" ? raw.targetType : null;
  if (!targetType) fields.targetType = ["Đích đến phải là section hoặc route nội bộ."];
  const targetValue = typeof raw.targetValue === "string" ? raw.targetValue.trim() : "";
  if (targetType === "section") {
    if (!(navTargetableSections as readonly string[]).includes(targetValue)) {
      fields.targetValue = ["Anchor không tồn tại trên trang Home."];
    } else if (options.enabledSections && !options.enabledSections.has(targetValue)) {
      fields.targetValue = ["Section đích đang bị tắt trên Home."];
    }
  } else if (targetType === "route") {
    if (!(navRouteAllowlist as readonly string[]).includes(targetValue)) {
      fields.targetValue = ["Route đích không nằm trong danh sách cho phép."];
    }
  } else if (!targetValue) {
    fields.targetValue = ["Cần chọn đích đến cho mục menu."];
  }
  const sortOrder = readNonNegativeInt(raw.sortOrder);
  if (sortOrder === null) fields.sortOrder = ["Thứ tự phải là số nguyên không âm."];
  const isEnabled = readBoolean(raw.isEnabled);
  if (isEnabled === null) fields.isEnabled = ["Trạng thái hiển thị phải là bật hoặc tắt."];
  if (Object.keys(fields).length > 0 || !targetType || sortOrder === null || isEnabled === null) return { value: null, fields };
  return {
    value: { key, label, targetType, targetValue, sortOrder, isEnabled },
    fields: null
  };
}

export function validateNavigationList(raw: unknown, options: { enabledSections?: ReadonlySet<string> } = {}): ValidationResult<NavigationItemConfig[]> {
  if (!Array.isArray(raw)) return { value: null, fields: { navigation: ["Cần là danh sách mục menu."] } };
  if (raw.length > maxNavigationItems) return { value: null, fields: { navigation: [`Menu tối đa ${maxNavigationItems} mục.`] } };
  const items: NavigationItemConfig[] = [];
  const fields: Record<string, string[]> = {};
  const seenKeys = new Set<string>();
  raw.forEach((entry, index) => {
    const result = validateNavigationInput(entry, options);
    if (result.fields) {
      for (const [name, messages] of Object.entries(result.fields)) fields[`navigation.${index}.${name}`] = messages;
      return;
    }
    if (seenKeys.has(result.value.key)) {
      fields[`navigation.${index}.key`] = ["Khóa menu bị trùng."];
      return;
    }
    seenKeys.add(result.value.key);
    items.push(result.value);
  });
  if (Object.keys(fields).length > 0) return { value: null, fields };
  return { value: items, fields: null };
}

/**
 * Public view of the stored navigation: disabled items and items whose section
 * target is currently disabled never reach the client, so links cannot break.
 */
export function toPublicNavigation(
  items: readonly (NavigationItemConfig | NavigationItemRow)[],
  sections: readonly HomeSectionConfig[]
): PublicNavigationItem[] {
  const enabledSections = new Set(sections.filter((section) => section.isEnabled).map((section) => section.key));
  return items
    .filter((item) => item.isEnabled)
    .filter((item) => item.targetType !== "section" || enabledSections.has(item.targetValue as HomeSectionKey))
    .sort((left, right) => left.sortOrder - right.sortOrder || left.key.localeCompare(right.key))
    .map((item) => ({
      key: item.key,
      label: item.label,
      targetType: item.targetType,
      href: item.targetType === "section" ? `#${homeSectionAnchors[item.targetValue as keyof typeof homeSectionAnchors]}` : item.targetValue
    }));
}

/** Human-readable target for the admin editor; never a CSS selector. */
export function describeNavTarget(targetType: NavTargetType, targetValue: string): string {
  if (targetType === "route") {
    if (targetValue === "/") return "Trang chủ";
    if (targetValue === "/projects") return "Thư viện dự án";
    if (targetValue === "/en/projects") return "Project archive (EN)";
    return targetValue;
  }
  const labels: Record<string, string> = {
    hero: "Đầu trang — Hero",
    about: "Câu chuyện — Về tôi",
    projects: "Dự án nổi bật",
    capabilities: "Năng lực",
    services: "Dịch vụ",
    process: "Quy trình",
    experience: "Kinh nghiệm",
    certificates: "Chứng chỉ",
    faq: "Câu hỏi thường gặp",
    contact: "Liên hệ"
  };
  return labels[targetValue] ?? targetValue;
}
