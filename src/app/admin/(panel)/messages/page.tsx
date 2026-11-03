import type { Metadata } from "next";
import { AdminResourceManager } from "@/features/admin/components/AdminResourceManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Tin nhắn liên hệ — Admin" };

export default function AdminMessagesPage() {
  return (
    <>
      <div className="admin-page-heading admin-page-heading--compact">
        <div>
          <p className="admin-kicker">HỘP THƯ</p>
          <h1>Tin nhắn liên hệ.</h1>
          <p>Đọc và cập nhật trạng thái các lời nhắn gửi qua form liên hệ trên Home.</p>
        </div>
      </div>
      <AdminResourceManager resource="messages" />
    </>
  );
}
