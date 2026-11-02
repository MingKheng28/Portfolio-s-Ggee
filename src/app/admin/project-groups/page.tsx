import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { hasAdminSession } from "@/lib/admin-auth";
import { AdminProjectPageFrame } from "@/features/admin/components/AdminProjectPageFrame";
import { AdminProjectGroupsConsole } from "@/features/admin/components/AdminProjectGroupsConsole";
import "@/features/admin/admin.css";
import "@/features/admin/project-console.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Nhóm nội dung — Admin" };

export default async function AdminProjectGroupsPage() {
  if (!(await hasAdminSession())) redirect("/admin/login");
  return <AdminProjectPageFrame><AdminProjectGroupsConsole /></AdminProjectPageFrame>;
}
