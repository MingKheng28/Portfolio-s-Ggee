"use client";

const endpoints = [
  { method: "GET", path: "/api/v1/profile", audience: "Công khai", purpose: "Hồ sơ và metadata công khai" },
  { method: "GET", path: "/api/v1/projects", audience: "Công khai", purpose: "Danh sách dự án đã xuất bản" },
  { method: "GET", path: "/api/v1/projects/{slug}", audience: "Công khai", purpose: "Chi tiết một dự án đã xuất bản" },
  { method: "GET", path: "/api/v1/content", audience: "Công khai", purpose: "Kỹ năng, dịch vụ, quy trình và liên kết" },
  { method: "POST", path: "/api/v1/contact", audience: "Công khai · giới hạn tần suất", purpose: "Nhận tin nhắn liên hệ" },
  { method: "GET", path: "/api/admin/overview", audience: "Admin", purpose: "Kết nối database và số liệu tổng quan" },
  { method: "GET · POST · PATCH", path: "/api/admin/{resource}", audience: "Admin", purpose: "Đọc, tạo hoặc cập nhật hồ sơ và cài đặt" },
  { method: "GET · POST", path: "/api/admin/{resource}", audience: "Admin", purpose: "Danh sách và tạo dự án, nhóm, kỹ năng, nội dung" },
  { method: "GET · PATCH · DELETE", path: "/api/admin/{resource}/{id}", audience: "Admin", purpose: "Quản lý từng mục theo ID" },
  { method: "POST", path: "/api/admin/projects/{id}/publish", audience: "Admin", purpose: "Kiểm tra rồi xuất bản dự án" },
  { method: "GET · PATCH", path: "/api/admin/messages/{id}", audience: "Admin", purpose: "Xem và cập nhật trạng thái hộp thư" }
];

export function AdminApiCatalog() {
  return (
    <section className="admin-panel admin-api-catalog" aria-labelledby="api-catalog-title">
      <div className="admin-panel__heading">
        <div>
          <p className="admin-kicker">API CỦA PORTFOLIO</p>
          <h2 id="api-catalog-title">Danh mục endpoint</h2>
        </div>
        <span className="admin-count">{endpoints.length} endpoint</span>
      </div>

      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead><tr><th>Phương thức</th><th>Đường dẫn</th><th>Quyền</th><th>Mục đích</th></tr></thead>
          <tbody>
            {endpoints.map((endpoint) => (
              <tr key={`${endpoint.method}-${endpoint.path}-${endpoint.purpose}`}>
                <td><span className={`admin-method admin-method--${endpoint.method.startsWith("GET") ? "get" : endpoint.method.startsWith("POST") ? "post" : "write"}`}>{endpoint.method}</span></td>
                <td><code>{endpoint.path}</code></td>
                <td><span className={endpoint.audience.startsWith("Admin") ? "admin-access admin-access--private" : "admin-access"}>{endpoint.audience}</span></td>
                <td>{endpoint.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="admin-panel__footnote">Mọi route <code>/api/admin/*</code> đều xác thực lại phiên ở server. API công khai chỉ trả dự án đã xuất bản và nội dung được bật công khai.</p>
    </section>
  );
}
