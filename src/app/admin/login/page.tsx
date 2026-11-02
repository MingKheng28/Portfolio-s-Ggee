import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/features/admin/components/AdminLoginForm";
import { hasAdminSession } from "@/lib/admin-auth";
import "@/features/admin/admin.css";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (await hasAdminSession()) redirect("/admin/dashboard");

  return (
    <main className="admin-login">
      <section className="admin-login__art" aria-label="Portfolio Admin">
        <a className="admin-login__brand" href="/" aria-label="Về trang chủ portfolio">
          <span className="admin-login__brand-mark">P</span>
          <span>PORTFOLIO <b>ADMIN</b></span>
        </a>
        <div className="admin-login__art-copy">
          <p className="admin-kicker">KHÔNG GIAN QUẢN TRỊ</p>
          <h1>Mọi thứ<br />bắt đầu từ<br /><em>một nơi.</em></h1>
          <p>Quản lý nội dung, dự án và các API đang phục vụ portfolio.</p>
        </div>
        <div className="admin-login__index" aria-hidden="true">
          <span>01 / CONTENT</span><span>02 / PROJECTS</span><span>03 / API</span>
        </div>
      </section>

      <section className="admin-login__form-wrap">
        <div className="admin-login__form-heading">
          <p className="admin-kicker">ĐĂNG NHẬP</p>
          <h2>Chào mừng trở lại.</h2>
          <p>Đăng nhập bằng tên người dùng và mật khẩu quản trị từ môi trường server.</p>
        </div>
        <AdminLoginForm />
        <a className="admin-login__back" href="/">← Quay lại portfolio</a>
      </section>
    </main>
  );
}
