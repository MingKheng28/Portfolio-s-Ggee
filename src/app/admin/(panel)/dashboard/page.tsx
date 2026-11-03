import type { Metadata } from "next";
import { AdminWorkspace } from "@/features/admin/components/AdminWorkspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminDashboardPage() {
  return <AdminWorkspace />;
}
