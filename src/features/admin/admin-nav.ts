import type { HomeSectionKey } from "@/features/home/config";

/**
 * Single registry for the authenticated admin area. The shell sidebar, the
 * breadcrumb and the active state all derive from this list plus the current
 * pathname — there is no per-page navigation copy and no client state that
 * decides which route is current.
 */

export type AdminNavItem = {
  key: string;
  label: string;
  icon: string;
  href: string;
  /** Paths (besides the item href itself) that keep this item active. */
  extraMatches?: readonly string[];
  children?: readonly AdminNavItem[];
  /** Renders the "new contact messages" badge from the overview payload. */
  badge?: "messages";
  /** Sidebar entries that only make sense as children (rendered smaller). */
  isSubItem?: boolean;
};

export const adminNavGroups: readonly { group: string; items: readonly AdminNavItem[] }[] = [
  {
    group: "TỔNG QUAN",
    items: [{ key: "dashboard", label: "Tổng quan", icon: "◫", href: "/admin/dashboard" }]
  },
  {
    group: "TRANG CHỦ",
    items: [
      {
        key: "home",
        label: "Dòng chảy Home",
        icon: "◈",
        href: "/admin/home",
        children: [
          { key: "home-hero", label: "Hero & Lanyard", icon: "▣", href: "/admin/home/hero" },
          { key: "home-about", label: "Câu chuyện", icon: "◌", href: "/admin/home/about" },
          { key: "home-capabilities", label: "Năng lực", icon: "✦", href: "/admin/home/capabilities" },
          { key: "home-services", label: "Dịch vụ", icon: "◇", href: "/admin/home/services" },
          { key: "home-process", label: "Quy trình", icon: "↗", href: "/admin/home/process" },
          { key: "home-experience", label: "Kinh nghiệm", icon: "◷", href: "/admin/home/experience" },
          { key: "home-faq", label: "Hỏi đáp", icon: "?", href: "/admin/home/faq" },
          { key: "home-contact", label: "Liên hệ", icon: "✳", href: "/admin/home/contact" }
        ]
      },
      {
        key: "projects",
        label: "Dự án",
        icon: "▧",
        href: "/admin/projects",
        children: [{ key: "project-groups", label: "Nhóm dự án", icon: "▤", href: "/admin/project-groups" }]
      },
      { key: "certificates", label: "Chứng chỉ", icon: "◉", href: "/admin/certificates" }
    ]
  },
  {
    group: "HỘP THƯ & TỆP",
    items: [
      { key: "messages", label: "Tin nhắn liên hệ", icon: "✉", href: "/admin/messages", badge: "messages" },
      { key: "media", label: "Thư viện ảnh", icon: "▦", href: "/admin/media" }
    ]
  },
  {
    group: "HỆ THỐNG",
    items: [{ key: "api", label: "Danh mục API", icon: "⌘", href: "/admin/api" }]
  }
];

export const adminNavItems: readonly AdminNavItem[] = adminNavGroups.flatMap((group) => group.items);

export type AdminBreadcrumb = { label: string; href?: string };

function findItem(key: string): AdminNavItem | undefined {
  return adminNavItems.find((item) => item.key === key);
}

/**
 * Resolves the active nav key and breadcrumb from the pathname alone, so
 * direct links, refresh and back/forward all land on the same navigation.
 */
export function resolveAdminLocation(pathname: string): { activeKey: string; breadcrumb: AdminBreadcrumb[] } {
  const clean = pathname.replace(/\/+$/, "") || "/admin";

  const matchSubItem = (item: AdminNavItem, child: AdminNavItem) =>
    clean === child.href || clean.startsWith(`${child.href}/`) || (child.extraMatches ?? []).some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));

  for (const item of adminNavItems) {
    const itemActive = clean === item.href || clean.startsWith(`${item.href}/`) || (item.extraMatches ?? []).some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
    const childMatch = item.children?.find((child) => matchSubItem(item, child));
    if (childMatch) {
      return {
        activeKey: childMatch.key,
        breadcrumb: [
          { label: item.label, href: item.href },
          { label: childMatch.label }
        ]
      };
    }
    if (itemActive) {
      const breadcrumb: AdminBreadcrumb[] = [{ label: item.label }];
      // Editor routes under /admin/home/<section> describe themselves via the child label.
      if (clean !== item.href && item.children) {
        breadcrumb[0] = { ...breadcrumb[0], href: item.href };
      }
      return { activeKey: item.key, breadcrumb };
    }
  }
  return { activeKey: "dashboard", breadcrumb: [{ label: "Tổng quan" }] };
}

/** Extra breadcrumb tail for deep routes (create/edit project). */
export function adminBreadcrumbTail(pathname: string): AdminBreadcrumb | null {
  const clean = pathname.replace(/\/+$/, "");
  if (clean === "/admin/projects/new") return { label: "Tạo nội dung" };
  if (/^\/admin\/projects\/[^/]+$/.test(clean)) return { label: "Biên tập dự án" };
  return null;
}

/**
 * Where each Home section is edited. Dedicated consoles (projects,
 * certificates) keep their own lifecycle UI; `null` marks sections whose
 * presentation is owned by code (visual interlude).
 */
export const homeSectionEditorHrefs: Record<HomeSectionKey, string | null> = {
  hero: "/admin/home/hero",
  about: "/admin/home/about",
  projects: "/admin/projects",
  capabilities: "/admin/home/capabilities",
  services: "/admin/home/services",
  process: "/admin/home/process",
  experience: "/admin/home/experience",
  certificates: "/admin/certificates",
  faq: "/admin/home/faq",
  "visual-interlude": null,
  contact: "/admin/home/contact"
};

export const homeSectionMeta: Record<HomeSectionKey, { name: string; hint: string }> = {
  hero: { name: "Hero & Lanyard", hint: "Hồ sơ, lời dẫn đầu trang và thẻ Lanyard 3D." },
  about: { name: "Câu chuyện", hint: "Tiểu sử hiển thị trong About sticky story." },
  projects: { name: "Dự án nổi bật", hint: "Dự án/tác phẩm đã xuất bản và nhóm dự án." },
  capabilities: { name: "Năng lực", hint: "Danh sách kỹ năng hiển thị trong section Năng lực." },
  services: { name: "Dịch vụ", hint: "Các gói dịch vụ và mô tả." },
  process: { name: "Quy trình", hint: "Các bước quy trình làm việc." },
  experience: { name: "Kinh nghiệm", hint: "Hành trình làm việc theo thời gian." },
  certificates: { name: "Chứng chỉ", hint: "Gallery chứng chỉ, bằng cấp đã xuất bản." },
  faq: { name: "Câu hỏi thường gặp", hint: "Câu hỏi và trả lời hiển thị trước liên hệ." },
  "visual-interlude": { name: "Khoảnh khắc thị giác", hint: "Phần trang trí giữ ở code (art direction)." },
  contact: { name: "Liên hệ", hint: "Lời mời liên hệ, email và mạng xã hội." }
};

/** Sections editable under /admin/home/<slug>; the rest route to consoles. */
export const adminHomeSectionSlugs = ["hero", "about", "capabilities", "services", "process", "experience", "faq", "contact"] as const;
export type AdminHomeSectionSlug = (typeof adminHomeSectionSlugs)[number];

export function isAdminHomeSectionSlug(value: string): value is AdminHomeSectionSlug {
  return (adminHomeSectionSlugs as readonly string[]).includes(value);
}
