import type { Metadata } from "next";
import { AdminHomeFlow } from "@/features/admin/components/AdminHomeFlow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Dòng chảy Home — Admin" };

export default function AdminHomeFlowPage() {
  return <AdminHomeFlow />;
}
