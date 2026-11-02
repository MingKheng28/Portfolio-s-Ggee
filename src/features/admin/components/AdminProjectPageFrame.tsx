"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminProjectPageFrame({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    setLoggingOut(true);
    await fetch("/api/admin/auth/sign-out", { method: "POST" }).catch(() => null);
    router.replace("/admin/login");
    router.refresh();
  }
  return <main className="admin-shell admin-projects-shell">
    <header className="admin-projects-topbar">
      <Link className="admin-projects-topbar__brand" href="/admin/dashboard"><span className="admin-projects-topbar__mark">P</span><span>PORTFOLIO / ADMIN STUDIO</span></Link>
      <nav className="admin-projects-topbar__nav" aria-label="Điều hướng quản trị"><Link href="/admin/dashboard">Tổng quan</Link><Link href="/admin/projects">Thư viện</Link><Link href="/admin/project-groups">Nhóm</Link><button disabled={loggingOut} onClick={logout} type="button">{loggingOut ? "Đang đăng xuất…" : "Đăng xuất"}</button></nav>
    </header>
    <div className="admin-projects-content">{children}</div>
  </main>;
}
