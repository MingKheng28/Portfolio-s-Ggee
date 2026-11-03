import type { Metadata } from "next";
import { AdminResourceManager } from "@/features/admin/components/AdminResourceManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Thư viện ảnh — Admin" };

export default function AdminMediaPage() {
  return (
    <>
      <div className="admin-page-heading admin-page-heading--compact">
        <div>
          <p className="admin-kicker">TỆP MEDIA</p>
          <h1>Thư viện ảnh.</h1>
          <p>Ảnh dùng cho dự án, chứng chỉ và thẻ lanyard; tải lên từ trình chỉnh sửa của từng nội dung.</p>
        </div>
      </div>
      <AdminResourceManager resource="media" />
    </>
  );
}
