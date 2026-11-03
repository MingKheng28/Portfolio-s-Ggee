import type { Metadata } from "next";
import { AdminProjectEditor } from "@/features/admin/components/AdminProjectsConsole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Tạo nội dung — Admin" };

type Props = { searchParams: Promise<{ type?: string }> };
export default async function AdminNewProjectPage({ searchParams }: Props) {
  const query = await searchParams;
  const type = query.type === "product" ? "product" : "project";
  return <AdminProjectEditor initialType={type} />;
}
