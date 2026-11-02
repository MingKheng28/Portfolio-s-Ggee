import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { hasAdminSession } from "@/lib/admin-auth";
import { AdminProjectPageFrame } from "@/features/admin/components/AdminProjectPageFrame";
import { AdminProjectsList } from "@/features/admin/components/AdminProjectsConsole";
import "@/features/admin/admin.css";
import "@/features/admin/project-console.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Thư viện dự án — Admin" };

export default async function AdminProjectsPage() {
  if (!(await hasAdminSession())) redirect("/admin/login");
  return <AdminProjectPageFrame><AdminProjectsList /></AdminProjectPageFrame>;
}
