"use client";

import Link from "next/link";
import { AdminApiCatalog, adminEndpointStats } from "@/features/admin/components/AdminApiCatalog";
import { useAdminOverview } from "@/features/admin/components/AdminShell";

/**
 * Dashboard content only. The chrome (sidebar, topbar, breadcrumb, logout)
 * lives in the shared AdminShell so every authenticated admin route renders
 * the same navigation.
 */

const quickLinks = [
  { key: "lanyard", label: "Hero & Lanyard", icon: "▣", href: "/admin/home/hero" },
  { key: "projects", label: "Dự án", icon: "▧", href: "/admin/projects" },
  { key: "certificates", label: "Chứng chỉ & thành tích", icon: "✧", href: "/admin/certificates" },
  { key: "home", label: "Dòng chảy Home", icon: "◈", href: "/admin/home" },
  { key: "messages", label: "Tin nhắn liên hệ", icon: "✉", href: "/admin/messages" }
] as const;

export function AdminWorkspace() {
  const { overview, loading, error } = useAdminOverview();
  const databaseConnected = overview?.database.connected === true;

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="admin-kicker">KHÔNG GIAN QUẢN TRỊ</p><h1>Chào buổi sáng.</h1><p>Quản lý portfolio và theo dõi trạng thái các API từ đây.</p></div>
      </div>

      {!loading && overview?.database.connected === false && (
        <div className="admin-setup-callout" role="status">
          <span className="admin-setup-callout__icon" aria-hidden="true">!</span>
          <div><strong>{overview.database.configured ? "Chưa kết nối được database" : "Cần thêm chuỗi PostgreSQL pooled"}</strong>
            <p>{overview.database.message ?? `Thêm ${overview.database.missingSetting} vào .env để bật quản lý dữ liệu. Chuỗi kết nối chỉ được sử dụng trên server.`}</p></div>
          <code>DATABASE_URL</code>
        </div>
      )}
      {error && <p className="admin-form-error" role="alert">{error}</p>}

      <div className="admin-stats">
        <article className="admin-stat-card"><span>Tổng dự án</span><strong>{loading || !databaseConnected ? "—" : overview.stats.projects}</strong><small>Trong portfolio</small></article>
        <article className="admin-stat-card"><span>Đã xuất bản</span><strong>{loading || !databaseConnected ? "—" : overview.stats.published}</strong><small>Hiển thị công khai</small></article>
        <article className="admin-stat-card"><span>Bản nháp</span><strong>{loading || !databaseConnected ? "—" : overview.stats.drafts}</strong><small>Chưa công khai</small></article>
        <article className="admin-stat-card admin-stat-card--accent"><span>Tin nhắn mới</span><strong>{loading || !databaseConnected ? "—" : overview.stats.newMessages}</strong><small>Cần được xem</small></article>
      </div>

      <div className="admin-overview-grid">
        <section className="admin-panel admin-quick-panel">
          <div className="admin-panel__heading"><div><p className="admin-kicker">BẮT ĐẦU NHANH</p><h2>Quản lý portfolio</h2></div><span className="admin-panel__ornament" aria-hidden="true">✳</span></div>
          <p>Chỉnh sửa nội dung đang hiển thị trên trang Home, quản lý dự án và xem dữ liệu liên hệ.</p>
          <div className="admin-quick-links">
            {quickLinks.map((link) => (
              <Link key={link.key} href={link.href}><span aria-hidden="true">{link.icon}</span>{link.label}<b aria-hidden="true">↗</b></Link>
            ))}
          </div>
        </section>
        <section className="admin-panel admin-health-panel">
          <div className="admin-panel__heading"><div><p className="admin-kicker">TRẠNG THÁI</p><h2>API & dữ liệu</h2></div><span className={`admin-health-badge${databaseConnected ? " is-connected" : ""}`}><i />{databaseConnected ? "Online" : "Setup"}</span></div>
          <div className="admin-health-row"><span>Public API</span><strong>{adminEndpointStats.public} endpoint công khai</strong><i className={databaseConnected ? "is-ready" : ""} /></div>
          <div className="admin-health-row"><span>Admin API</span><strong>CRUD + ảnh + phiên</strong><i className="is-ready" /></div>
          <div className="admin-health-row"><span>Supabase</span><strong>{databaseConnected ? "Đã kết nối" : "Chờ cấu hình"}</strong><i className={databaseConnected ? "is-ready" : ""} /></div>
          <Link className="admin-text-link" href="/admin/api">Xem danh mục API <span aria-hidden="true">→</span></Link>
        </section>
      </div>
      <AdminApiCatalog />
    </>
  );
}
