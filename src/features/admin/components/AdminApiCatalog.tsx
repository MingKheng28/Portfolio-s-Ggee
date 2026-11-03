"use client";

const endpoints = [  { method: "GET", path: "/api/v1/profile", audience: "Công khai", purpose: "Hồ sơ và metadata portfolio" },
  { method: "GET", path: "/api/v1/lanyard", audience: "Công khai", purpose: "Thông tin mặt thẻ lanyard" },
  { method: "GET", path: "/api/v1/lanyard/card.svg?side=front|back", audience: "Công khai", purpose: "Ảnh thẻ SVG hiện trên trang Home" },
  { method: "GET", path: "/api/v1/projects", audience: "Công khai", purpose: "Danh sách dự án đã xuất bản" },
  { method: "GET", path: "/api/v1/projects/{slug}", audience: "Công khai", purpose: "Chi tiết một dự án đã xuất bản" },
  { method: "GET", path: "/api/v1/project-groups", audience: "Công khai", purpose: "Nhóm dự án đang hiển thị" },
  { method: "GET", path: "/api/v1/content", audience: "Công khai", purpose: "Năng lực, dịch vụ, quy trình, FAQ và liên kết" },
  { method: "GET", path: "/api/v1/home-config", audience: "Công khai", purpose: "Thứ tự section Home và menu header đang bật" },
  { method: "GET", path: "/api/v1/media/{assetId}", audience: "Công khai", purpose: "Ảnh được gắn với nội dung công khai" },
  { method: "POST", path: "/api/v1/contact", audience: "Công khai · giới hạn tần suất", purpose: "Form liên hệ trên Home" },
  { method: "GET", path: "/api/admin/overview", audience: "Admin", purpose: "Trạng thái database và số liệu portfolio" },
  { method: "POST", path: "/api/admin/auth/login", audience: "Admin", purpose: "Tạo phiên quản trị từ thông tin trong .env" },
  { method: "GET", path: "/api/admin/auth/session", audience: "Admin", purpose: "Kiểm tra phiên quản trị" },
  { method: "POST", path: "/api/admin/auth/logout", audience: "Admin", purpose: "Kết thúc phiên quản trị" },
  { method: "GET · PATCH", path: "/api/admin/home-config", audience: "Admin", purpose: "Đọc và lưu menu header, thứ tự/hiển thị section Home" },
  { method: "GET · PATCH", path: "/api/admin/lanyard", audience: "Admin", purpose: "Đọc và lưu thẻ, ảnh chân dung, logo" },
  { method: "GET", path: "/api/admin/{resource}", audience: "Admin", purpose: "Đọc hồ sơ, nội dung Home, hộp thư và thư viện ảnh" },
  { method: "POST · PATCH", path: "/api/admin/{resource}", audience: "Admin", purpose: "Tạo mục nội dung hoặc lưu hồ sơ và cài đặt đơn" },
  { method: "GET · PATCH · DELETE", path: "/api/admin/{resource}/{id}", audience: "Admin", purpose: "Sửa, đổi trạng thái hoặc xóa bản ghi được hỗ trợ" },
  { method: "GET · POST", path: "/api/admin/projects", audience: "Admin", purpose: "Danh sách, lọc và tạo dự án hoặc tác phẩm" },
  { method: "GET · PATCH · DELETE", path: "/api/admin/projects/{id}", audience: "Admin", purpose: "Chỉnh sửa nội dung dự án" },
  { method: "POST", path: "/api/admin/projects/{id}/publish · unpublish · rights-approval", audience: "Admin", purpose: "Vòng đời xuất bản và xác nhận quyền artwork" },
  { method: "PUT", path: "/api/admin/projects/{id}/media", audience: "Admin", purpose: "Lưu ảnh bìa và gallery dự án" },
  { method: "GET · POST", path: "/api/admin/project-groups", audience: "Admin", purpose: "Danh sách và tạo nhóm dự án" },
  { method: "GET · PATCH · DELETE", path: "/api/admin/project-groups/{id}", audience: "Admin", purpose: "Chỉnh sửa và xóa nhóm dự án" },
  { method: "GET", path: "/api/v1/certificates", audience: "Công khai", purpose: "Gallery chứng chỉ, bằng cấp đã xuất bản" },
  { method: "GET · POST", path: "/api/admin/certificates", audience: "Admin", purpose: "Danh sách mọi trạng thái và tạo mục draft" },
  { method: "GET · PATCH · DELETE", path: "/api/admin/certificates/{id}", audience: "Admin", purpose: "Biên tập chứng chỉ; DELETE lưu trữ mềm" },
  { method: "POST", path: "/api/admin/certificates/{id}/publish · unpublish", audience: "Admin", purpose: "Vòng đời xuất bản chứng chỉ" },
  { method: "POST", path: "/api/admin/media/uploads · /complete", audience: "Admin", purpose: "Tải ảnh lên Storage, xác minh rồi tạo media" },
  { method: "GET · PATCH · DELETE", path: "/api/admin/media/{id}", audience: "Admin", purpose: "Xem, sửa alt text hoặc xóa ảnh không còn được dùng" }
];

/** Single source for endpoint counts shown elsewhere (dashboard health panel). */
export const adminEndpointStats = {
  total: endpoints.length,
  public: endpoints.filter((endpoint) => endpoint.audience.startsWith("Công khai")).length
};

export function AdminApiCatalog() {
  return (
    <section className="admin-panel admin-api-catalog" aria-labelledby="api-catalog-title">
      <div className="admin-panel__heading">
        <div>
          <p className="admin-kicker">API CỦA PORTFOLIO</p>
          <h2 id="api-catalog-title">Danh mục endpoint</h2>
        </div>
        <span className="admin-count">{endpoints.length} nhóm route</span>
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

      <p className="admin-panel__footnote">Route quản trị xác thực phiên ở server. API công khai chỉ trả nội dung portfolio đã xuất bản, gallery ảnh được phép công khai và thẻ lanyard.</p>
    </section>
  );
}
