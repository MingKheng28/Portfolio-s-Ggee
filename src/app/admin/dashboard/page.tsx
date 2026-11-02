import { redirect } from "next/navigation";
import { AdminWorkspace } from "@/features/admin/components/AdminWorkspace";
import { hasAdminSession } from "@/lib/admin-auth";
import "@/features/admin/admin.css";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminDashboardPage() {
  if (!(await hasAdminSession())) redirect("/admin/login");
  return <AdminWorkspace />;
}
