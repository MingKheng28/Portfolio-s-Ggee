import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { hasAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/features/admin/components/AdminShell";
import "@/features/admin/admin.css";
import "@/features/admin/project-console.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Authenticated admin shell. One layout guards every admin page and renders
 * the shared sidebar/topbar; /admin/login intentionally lives outside this
 * route group.
 */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  return <AdminShell>{children}</AdminShell>;
}
