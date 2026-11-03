import type { Metadata } from "next";
import { AdminCertificatesConsole } from "@/features/admin/components/AdminCertificatesConsole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Chứng chỉ & thành tích — Admin" };

export default function AdminCertificatesPage() {
  return <AdminCertificatesConsole />;
}
