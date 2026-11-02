"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminApiCatalog } from "@/features/admin/components/AdminApiCatalog";
import { AdminLanyardEditor } from "@/features/admin/components/AdminLanyardEditor";
import { AdminResourceManager } from "@/features/admin/components/AdminResourceManager";

type ResourceKey = "profile" | "settings" | "projects" | "project-groups" | "skills" | "services" | "process-steps" | "experiences" | "social-links" | "faqs" | "messages" | "media";
type SectionKey = "overview" | "api" | "lanyard" | ResourceKey;

const navigation: { group: string; items: { key: SectionKey; label: string; icon: string }[] }[] = [
  { group: "TỔNG QUAN", items: [{ key: "overview", label: "Tổng quan", icon: "◫" }, { key: "api", label: "Danh mục API", icon: "⌘" }] },
  { group: "TRANG HOME", items: [
    { key: "lanyard", label: "Thẻ lanyard", icon: "▣" }, { key: "profile", label: "Hồ sơ cá nhân", icon: "◌" },
    { key: "settings", label: "Nội dung đầu trang", icon: "✳" }, { key: "projects", label: "Dự án", icon: "▧" },
    { key: "project-groups", label: "Nhóm dự án", icon: "▤" }, { key: "skills", label: "Năng lực", icon: "✦" },
    { key: "services", label: "Dịch vụ", icon: "◇" }, { key: "process-steps", label: "Quy trình", icon: "↗" },
    { key: "experiences", label: "Kinh nghiệm", icon: "◷" }, { key: "faqs", label: "Câu hỏi thường gặp", icon: "?" },
    { key: "social-links", label: "Liên hệ & mạng xã hội", icon: "↗" }
  ] },
  { group: "HỘP THƯ & TỆP", items: [{ key: "messages", label: "Tin nhắn liên hệ", icon: "✉" }, { key: "media", label: "Thư viện ảnh", icon: "▧" }] }
];

const resourceKeys = new Set<ResourceKey>([
  "profile", "settings", "projects", "project-groups", "skills", "services", "process-steps", "experiences", "social-links", "faqs", "messages", "media"
]);

type Overview = {
  database: { connected: boolean; configured: boolean; missingSetting?: string; message?: string };
  stats: { projects: number; published: number; drafts: number; newMessages: number };
};

export function AdminWorkspace() {
  const router = useRouter();
  const [active, setActive] = useState<SectionKey>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewError, setOverviewError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let current = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (response.status === 401) {
          router.replace("/admin/login");
          return null;
        }
        if (!response.ok) throw new Error(payload.error?.message ?? "Không tải được tổng quan.");
        return payload as Overview;
      })
      .then((payload) => { if (payload && current) setOverview(payload); })
      .catch((cause) => { if (current) setOverviewError(cause instanceof Error ? cause.message : "Không tải được tổng quan."); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [router]);

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const activeItem = navigation.flatMap((group) => group.items).find((item) => item.key === active);

  function openSection(key: SectionKey) {
    if (key === "projects") { router.push("/admin/projects"); return; }
    if (key === "project-groups") { router.push("/admin/project-groups"); return; }
    setActive(key);
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-sidebar__brand" href="/admin/dashboard">
          <span className="admin-sidebar__mark">P</span>
          <span><strong>PORTFOLIO</strong><small>ADMIN STUDIO</small></span>
        </a>
        <div className="admin-sidebar__site"><span className="admin-status-dot" />LOCAL WORKSPACE <small>v1.0</small></div>
        <nav aria-label="Điều hướng quản trị" className="admin-nav">
          {navigation.map((group) => (
            <div className="admin-nav__group" key={group.group}>
              <p className="admin-nav__label">{group.group}</p>
              {group.items.map((item) => (
                <button
                  aria-current={active === item.key ? "page" : undefined}
                  className={`admin-nav__item${active === item.key ? " is-active" : ""}`}
                  key={item.key}
                  onClick={() => openSection(item.key)}
                  type="button"
                ><span className="admin-nav__icon" aria-hidden="true">{item.icon}</span>{item.label}{item.key === "messages" && overview?.stats.newMessages ? <span className="admin-nav__badge">{overview.stats.newMessages}</span> : null}</button>
              ))}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar__bottom">
          <a href="/" target="_blank" rel="noreferrer">Mở portfolio <span aria-hidden="true">↗</span></a>
          <button disabled={loggingOut} onClick={logout} type="button"><span aria-hidden="true">↪</span>{loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}</button>
          <p>ADMIN CONSOLE <span>•</span> PRIVATE</p>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb"><span>ADMIN</span><i>/</i><strong>{activeItem?.label ?? (active === "api" ? "Danh mục API" : "Tổng quan")}</strong></div>
          <div className="admin-topbar__right">
            <span className={`admin-connection${overview?.database.connected ? " is-connected" : ""}`}><i />{overview?.database.connected ? "Database đã kết nối" : "Database chưa kết nối"}</span>
            <span className="admin-avatar" aria-label="Tài khoản admin">A</span>
          </div>
        </header>

        <div className="admin-content">
          {active === "overview" && (
            <>
              <div className="admin-page-heading">
                <div><p className="admin-kicker">KHÔNG GIAN QUẢN TRỊ</p><h1>Chào buổi sáng.</h1><p>Quản lý portfolio và theo dõi trạng thái các API từ đây.</p></div>
                <span className="admin-page-heading__mark" aria-hidden="true">P<span>.</span></span>
              </div>

              {!loading && overview?.database.connected === false && (
                <div className="admin-setup-callout" role="status">
                  <span className="admin-setup-callout__icon" aria-hidden="true">!</span>
                  <div><strong>{overview.database.configured ? "Chưa kết nối được database" : "Cần thêm chuỗi PostgreSQL pooled"}</strong>
                    <p>{overview.database.message ?? `Thêm ${overview.database.missingSetting} vào .env để bật quản lý dữ liệu. Chuỗi kết nối chỉ được sử dụng trên server.`}</p></div>
                  <code>DATABASE_URL</code>
                </div>
              )}
              {overviewError && <p className="admin-form-error" role="alert">{overviewError}</p>}

              <div className="admin-stats">
                <article className="admin-stat-card"><span>Tổng dự án</span><strong>{loading || !overview?.database.connected ? "—" : overview.stats.projects}</strong><small>Trong portfolio</small><b aria-hidden="true">01</b></article>
                <article className="admin-stat-card"><span>Đã xuất bản</span><strong>{loading || !overview?.database.connected ? "—" : overview.stats.published}</strong><small>Hiển thị công khai</small><b aria-hidden="true">02</b></article>
                <article className="admin-stat-card"><span>Bản nháp</span><strong>{loading || !overview?.database.connected ? "—" : overview.stats.drafts}</strong><small>Chưa công khai</small><b aria-hidden="true">03</b></article>
                <article className="admin-stat-card admin-stat-card--accent"><span>Tin nhắn mới</span><strong>{loading || !overview?.database.connected ? "—" : overview.stats.newMessages}</strong><small>Cần được xem</small><b aria-hidden="true">04</b></article>
              </div>

              <div className="admin-overview-grid">
                <section className="admin-panel admin-quick-panel">
                  <div className="admin-panel__heading"><div><p className="admin-kicker">BẮT ĐẦU NHANH</p><h2>Quản lý portfolio</h2></div><span className="admin-panel__ornament">✳</span></div>
                  <p>Chỉnh sửa nội dung đang hiển thị trên trang Home, quản lý dự án và xem dữ liệu liên hệ.</p>
                  <div className="admin-quick-links">
                    {(["lanyard", "projects", "profile", "messages"] as const).map((key) => {
                      const item = navigation.flatMap((group) => group.items).find((entry) => entry.key === key)!;
                      return <button key={key} onClick={() => openSection(key)} type="button"><span>{item.icon}</span>{item.label}<b aria-hidden="true">↗</b></button>;
                    })}
                  </div>
                </section>
                <section className="admin-panel admin-health-panel">
                  <div className="admin-panel__heading"><div><p className="admin-kicker">TRẠNG THÁI</p><h2>API & dữ liệu</h2></div><span className={`admin-health-badge${overview?.database.connected ? " is-connected" : ""}`}><i />{overview?.database.connected ? "Online" : "Setup"}</span></div>
                  <div className="admin-health-row"><span>Public API</span><strong>9 endpoint</strong><i className={overview?.database.connected ? "is-ready" : ""} /></div>
                  <div className="admin-health-row"><span>Admin API</span><strong>CRUD + ảnh + phiên</strong><i className="is-ready" /></div>
                  <div className="admin-health-row"><span>Supabase</span><strong>{overview?.database.connected ? "Đã kết nối" : "Chờ cấu hình"}</strong><i className={overview?.database.connected ? "is-ready" : ""} /></div>
                  <button className="admin-text-link" onClick={() => setActive("api")} type="button">Xem danh mục API <span aria-hidden="true">→</span></button>
                </section>
              </div>
              <AdminApiCatalog />
            </>
          )}

          {active === "api" && <><div className="admin-page-heading admin-page-heading--compact"><div><p className="admin-kicker">API REGISTRY</p><h1>Danh mục API.</h1><p>Các endpoint công khai và endpoint quản trị của portfolio.</p></div></div><AdminApiCatalog /></>}
          {active === "lanyard" && <><div className="admin-page-heading admin-page-heading--compact"><div><p className="admin-kicker">THẺ TRANG HOME</p><h1>Thẻ lanyard.</h1><p>Chỉnh sửa ảnh và thông tin trên thẻ đang hiển thị ở phần mở đầu portfolio.</p></div></div><AdminLanyardEditor /></>}
          {resourceKeys.has(active as ResourceKey) && active !== "projects" && active !== "project-groups" && <>
            <div className="admin-page-heading admin-page-heading--compact"><div><p className="admin-kicker">QUẢN LÝ NỘI DUNG</p><h1>{activeItem?.label ?? "Tài nguyên"}.</h1><p>Đọc và cập nhật dữ liệu qua API quản trị có xác thực.</p></div></div>
            <AdminResourceManager resource={active as ResourceKey} />
          </>}
        </div>
        <footer className="admin-footer"><span>PORTFOLIO ADMIN</span><span>CONTENT · API · CONTROL</span></footer>
      </div>
    </main>
  );
}
