import type { Metadata } from "next";
import { AdminProjectEditor } from "@/features/admin/components/AdminProjectsConsole";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Biên tập nội dung — Admin" };

type Props = { params: Promise<{ id: string }> };
export default async function AdminEditProjectPage({ params }: Props) {
  const { id } = await params;
  return <AdminProjectEditor projectId={id} />;
}
