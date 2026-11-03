import type { Metadata } from "next";
import { AdminProjectGroupsConsole } from "@/features/admin/components/AdminProjectGroupsConsole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Nhóm nội dung — Admin" };

export default function AdminProjectGroupsPage() {
  return <AdminProjectGroupsConsole />;
}
