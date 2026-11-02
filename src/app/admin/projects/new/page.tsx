import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { hasAdminSession } from "@/lib/admin-auth";
import { AdminProjectPageFrame } from "@/features/admin/components/AdminProjectPageFrame";
import { AdminProjectEditor } from "@/features/admin/components/AdminProjectsConsole";
import "@/features/admin/admin.css";
import "@/features/admin/project-console.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Tạo nội dung — Admin" };

type Props = { searchParams: Promise<{ type?: string }> };
export default async function AdminNewProjectPage({ searchParams }: Props) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const query = await searchParams;
  const type = query.type === "product" ? "product" : "project";
  return <AdminProjectPageFrame><AdminProjectEditor initialType={type} /></AdminProjectPageFrame>;
}
