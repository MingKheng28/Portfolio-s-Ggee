import type { Metadata } from "next";
import { AdminProjectsList } from "@/features/admin/components/AdminProjectsConsole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Thư viện dự án — Admin" };

export default function AdminProjectsPage() {
  return <AdminProjectsList />;
}
