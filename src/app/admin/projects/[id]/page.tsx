import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { hasAdminSession } from "@/lib/admin-auth";
import { AdminProjectPageFrame } from "@/features/admin/components/AdminProjectPageFrame";
import { AdminProjectEditor } from "@/features/admin/components/AdminProjectsConsole";
import "@/features/admin/admin.css";
import "@/features/admin/project-console.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Biên tập nội dung — Admin" };

type Props = { params: Promise<{ id: string }> };
export default async function AdminEditProjectPage({ params }: Props) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const { id } = await params;
  return <AdminProjectPageFrame><AdminProjectEditor projectId={id} /></AdminProjectPageFrame>;
}
