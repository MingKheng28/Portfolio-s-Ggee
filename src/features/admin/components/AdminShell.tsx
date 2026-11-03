"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminBreadcrumbTail, adminNavGroups, resolveAdminLocation } from "@/features/admin/admin-nav";

export type AdminOverview = {
  database: { connected: boolean; configured: boolean; missingSetting?: string; message?: string };
  stats: { projects: number; published: number; drafts: number; newMessages: number };
};

type AdminOverviewState = {
  overview: AdminOverview | null;
  loading: boolean;
  error: string;
};

const AdminOverviewContext = createContext<AdminOverviewState>({ overview: null, loading: true, error: "" });

/** Dashboard stats and the sidebar badge share one overview fetch. */
export function useAdminOverview() {
  return useContext(AdminOverviewContext);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [overviewError, setOverviewError] = useState("");
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    let current = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          router.replace("/admin/login");
          return null;
        }
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error?.message ?? "Không tải được trạng thái hệ thống.");
        return payload as AdminOverview;
      })
      .then((payload) => { if (payload && current) setOverview(payload); })
      .catch((cause) => { if (current) setOverviewError(cause instanceof Error ? cause.message : "Không tải được trạng thái hệ thống."); })
      .finally(() => { if (current) setOverviewLoading(false); });
    return () => { current = false; };
  }, [router]);

  // Close the mobile drawer whenever navigation lands on a new URL.
  useEffect(() => { setNavOpen(false); }, [pathname]);

  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);

  const { activeKey, breadcrumb } = resolveAdminLocation(pathname);
  const tail = adminBreadcrumbTail(pathname);
  const breadcrumbTrail = tail ? [...breadcrumb, tail] : breadcrumb;
  const databaseConnected = overview?.database.connected === true;

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => null);
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <AdminOverviewContext.Provider value={{ overview, loading: overviewLoading, error: overviewError }}>
      <main className={`admin-shell${navOpen ? " is-nav-open" : ""}`}>
        {navOpen && <button className="admin-nav-backdrop" aria-label="Đóng menu điều hướng" onClick={() => setNavOpen(false)} type="button" />}
        <aside className="admin-sidebar" id="admin-sidebar">
          <Link className="admin-sidebar__brand" href="/admin/dashboard">
            <span className="admin-sidebar__mark" aria-hidden="true">P</span>
            <span><strong>PORTFOLIO</strong><small>ADMIN STUDIO</small></span>
          </Link>
          <div className="admin-sidebar__site"><span className="admin-status-dot" />LOCAL WORKSPACE <small>v1.0</small></div>
          <nav aria-label="Điều hướng quản trị" className="admin-nav">
            {adminNavGroups.map((group) => (
              <div className="admin-nav__group" key={group.group}>
                <p className="admin-nav__label">{group.group}</p>
                {group.items.map((item) => (
                  <div key={item.key}>
                    <Link
                      aria-current={activeKey === item.key ? "page" : undefined}
                      className={`admin-nav__item${activeKey === item.key ? " is-active" : ""}`}
                      href={item.href}
                      onClick={() => setNavOpen(false)}
                    >
                      <span className="admin-nav__icon" aria-hidden="true">{item.icon}</span>{item.label}
                      {item.badge === "messages" && (overview?.stats.newMessages ?? 0) > 0
                        ? <span className="admin-nav__badge">{overview?.stats.newMessages}</span>
                        : null}
                    </Link>
                    {item.children && (
                      <div className="admin-nav__sublist">
                        {item.children.map((child) => (
                          <Link
                            aria-current={activeKey === child.key ? "page" : undefined}
                            className={`admin-nav__item admin-nav__item--sub${activeKey === child.key ? " is-active" : ""}`}
                            href={child.href}
                            key={child.key}
                            onClick={() => setNavOpen(false)}
                          >
                            <span className="admin-nav__icon" aria-hidden="true">{child.icon}</span>{child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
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
            <button
              aria-controls="admin-sidebar"
              aria-expanded={navOpen}
              className="admin-nav-toggle"
              onClick={() => setNavOpen((open) => !open)}
              type="button"
            ><span aria-hidden="true">{navOpen ? "✕" : "☰"}</span>Menu</button>
            <nav aria-label="Vị trí hiện tại" className="admin-breadcrumb">
              {breadcrumbTrail.map((crumb, index) => (
                <span key={`${crumb.label}-${index}`}>
                  {index > 0 && <i aria-hidden="true">/</i>}
                  {crumb.href && index < breadcrumbTrail.length - 1
                    ? <Link href={crumb.href}>{crumb.label}</Link>
                    : <strong>{crumb.label}</strong>}
                </span>
              ))}
            </nav>
            <div className="admin-topbar__right">
              <span className={`admin-connection${databaseConnected ? " is-connected" : ""}`}><i />{databaseConnected ? "Database đã kết nối" : "Database chưa kết nối"}</span>
              <span className="admin-avatar" aria-label="Tài khoản admin">A</span>
            </div>
          </header>

          <div className="admin-content">{children}</div>
          <footer className="admin-footer"><span>PORTFOLIO ADMIN</span><span>CONTENT · API · CONTROL</span></footer>
        </div>
      </main>
    </AdminOverviewContext.Provider>
  );
}
