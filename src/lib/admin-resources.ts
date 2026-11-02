import "server-only";

export type AdminResourceName =
  | "profile"
  | "settings"
  | "projects"
  | "project-groups"
  | "skills"
  | "services"
  | "process-steps"
  | "experiences"
  | "social-links"
  | "faqs"
  | "messages"
  | "media";

export type AdminResource = {
  label: string;
  table: string;
  primaryKey: string;
  fields: readonly string[];
  order: string;
  singleton?: boolean;
  readOnly?: boolean;
  createDefaults?: Record<string, unknown>;
  requiredOnCreate?: readonly string[];
};

export const adminResources: Record<AdminResourceName, AdminResource> = {
  profile: {
    label: "Hồ sơ",
    table: "portfolio_profile",
    primaryKey: "id",
    fields: ["full_name", "display_name", "headline", "intro", "biography", "email", "location", "availability", "seo_title", "seo_description"],
    order: "id.asc",
    singleton: true,
    createDefaults: { id: 1 },
    requiredOnCreate: ["full_name", "display_name", "email"]
  },
  settings: {
    label: "Cài đặt trang",
    table: "site_settings",
    primaryKey: "id",
    fields: ["hero_eyebrow", "hero_title", "hero_emphasis", "work_intro", "services_intro", "contact_intro"],
    order: "id.asc",
    singleton: true,
    createDefaults: { id: 1 }
  },
  projects: {
    label: "Dự án",
    table: "projects",
    primaryKey: "id",
    fields: ["slug", "title", "subtitle", "summary", "description", "challenge", "approach", "outcome", "client_name", "role", "year", "project_url", "repository_url", "cover_asset_id", "seo_title", "seo_description", "status", "featured", "sort_order", "group_id", "item_type"],
    order: "sort_order.asc,created_at.desc",
    createDefaults: { status: "draft", featured: false, sort_order: 0 },
    requiredOnCreate: ["slug", "title"]
  },
  "project-groups": {
    label: "Nhóm dự án",
    table: "project_groups",
    primaryKey: "id",
    fields: ["slug", "name", "description", "sort_order", "is_public"],
    order: "sort_order.asc,name.asc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["slug", "name"]
  },
  skills: {
    label: "Kỹ năng",
    table: "skills",
    primaryKey: "id",
    fields: ["name", "category", "sort_order", "is_public"],
    order: "sort_order.asc,name.asc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["name"]
  },
  services: {
    label: "Dịch vụ",
    table: "services",
    primaryKey: "id",
    fields: ["title", "description", "sort_order", "is_public"],
    order: "sort_order.asc,title.asc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["title"]
  },
  "process-steps": {
    label: "Quy trình",
    table: "process_steps",
    primaryKey: "id",
    fields: ["title", "detail", "sort_order", "is_public"],
    order: "sort_order.asc,title.asc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["title"]
  },
  experiences: {
    label: "Kinh nghiệm",
    table: "experiences",
    primaryKey: "id",
    fields: ["organization", "role", "description", "started_on", "ended_on", "sort_order", "is_public"],
    order: "sort_order.asc,started_on.desc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["organization", "role", "started_on"]
  },
  "social-links": {
    label: "Liên kết mạng xã hội",
    table: "social_links",
    primaryKey: "id",
    fields: ["label", "url", "sort_order", "is_public"],
    order: "sort_order.asc,label.asc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["label", "url"]
  },
  faqs: {
    label: "Câu hỏi thường gặp",
    table: "faqs",
    primaryKey: "id",
    fields: ["question", "answer", "sort_order", "is_public"],
    order: "sort_order.asc,id.asc",
    createDefaults: { sort_order: 0, is_public: true },
    requiredOnCreate: ["question", "answer"]
  },
  messages: {
    label: "Tin nhắn liên hệ",
    table: "contact_messages",
    primaryKey: "id",
    fields: ["status", "read_at", "replied_at"],
    order: "created_at.desc",
    readOnly: true
  },
  media: {
    label: "Tệp media",
    table: "media_assets",
    primaryKey: "id",
    fields: [],
    order: "created_at.desc",
    readOnly: true
  }
};

export function getAdminResource(value: string) {
  if (!Object.hasOwn(adminResources, value)) return null;
  return adminResources[value as AdminResourceName];
}

export function filterResourcePayload(resource: AdminResource, value: unknown, isCreate: boolean) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { error: "Nội dung gửi lên phải là một đối tượng JSON." } as const;
  }

  const source = value as Record<string, unknown>;
  const allowed = new Set(resource.fields);
  const payload: Record<string, string | number | boolean | null> = {};

  for (const [key, fieldValue] of Object.entries(source)) {
    if (["id", "created_at", "updated_at", "published_at"].includes(key)) continue;
    if (!allowed.has(key)) return { error: `Trường ${key} không được phép chỉnh sửa.` } as const;
    if (fieldValue !== null && !["string", "number", "boolean"].includes(typeof fieldValue)) {
      return { error: `Trường ${key} phải là giá trị đơn.` } as const;
    }
    payload[key] = fieldValue as string | number | boolean | null;
  }

  if (isCreate) {
    for (const field of resource.requiredOnCreate ?? []) {
      const fieldValue = payload[field];
      if (fieldValue === undefined || fieldValue === null || fieldValue === "") {
        return { error: `Cần điền trường ${field}.` } as const;
      }
    }
  }

  if (resource.table === "projects" && payload.status === "published") delete payload.status;

  if (resource.table === "contact_messages" && payload.status !== undefined
    && !["new", "read", "replied", "archived"].includes(String(payload.status))) {
    return { error: "Trạng thái tin nhắn không hợp lệ." } as const;
  }

  if (resource.singleton) payload.id = 1;
  return { payload } as const;
}
