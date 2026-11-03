import type { Metadata } from "next";
import { AdminApiCatalog } from "@/features/admin/components/AdminApiCatalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Danh mục API — Admin" };

export default function AdminApiPage() {
  return (
    <>
      <div className="admin-page-heading admin-page-heading--compact">
        <div>
          <p className="admin-kicker">API REGISTRY</p>
          <h1>Danh mục API.</h1>
          <p>Các endpoint công khai và endpoint quản trị của portfolio.</p>
        </div>
      </div>
      <AdminApiCatalog />
    </>
  );
}
