# Nghiên cứu nghiệp vụ và thiết kế backend portfolio

## Hiện trạng và mục tiêu

Ứng dụng đang dùng Next.js App Router; toàn bộ tên, email, phần giới thiệu, dự án, dịch vụ, quy trình và FAQ nằm trong `content/site.ts`. Các dự án hiện là ví dụ, không phải hồ sơ thật. Mục tiêu là một portfolio **một chủ sở hữu**, có bản nháp, xuất bản, sắp xếp nội dung và hộp thư liên hệ. Chưa có nhu cầu tài khoản công chúng, thương mại điện tử hay đa người thuê.

**Giả định cần xác nhận khi triển khai vận hành:** tên và nội dung thật, ngôn ngữ chính, có cần blog không, nơi lưu ảnh, nhà cung cấp đăng nhập admin, chính sách lưu/xóa tin nhắn. Các trường này không nên được điền bằng dữ liệu đoán.

## Nghiên cứu và quyết định

| Nguồn | Điều rút ra | Áp dụng |
| --- | --- | --- |
| [Next.js: Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data) và [Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend) | Server Component có thể đọc database trực tiếp; gọi API nội bộ từ Server Component tạo thêm một lượt HTTP. | Trang công khai đọc qua lớp truy cập dữ liệu server; Route Handler dành cho client/admin và tích hợp ngoài. |
| [Next.js: Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) | `app/api/.../route.ts` hỗ trợ các HTTP method thông dụng. | Thiết kế endpoint theo tài nguyên và method. |
| [Next.js: Authentication](https://nextjs.org/docs/app/guides/authentication) | Kiểm tra quyền ở từng Server Action/Route Handler và lớp dữ liệu; thư viện auth được khuyến nghị cho ứng dụng thực tế. | Chọn auth provider trước khi mở API ghi; không coi trang admin ẩn là cơ chế bảo vệ. |
| [PostgreSQL: Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) | Primary key, foreign key, unique và check bảo vệ tính toàn vẹn. | Dùng ràng buộc cho slug, trạng thái, quan hệ dự án–kỹ năng và ngày kinh nghiệm. |
| [PostgreSQL: Row Security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | Khi bật RLS mà không có policy, các vai trò thông thường không đọc/ghi được; chủ bảng thường có thể bỏ qua RLS. | Migration bật RLS, không cấp policy cho Data API; ứng dụng dùng kết nối server có quyền riêng. Cần cấu hình vai trò triển khai cẩn thận. |
| [OWASP API1:2023](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/) | Mỗi endpoint nhận ID phải kiểm tra quyền đối với đối tượng đó. | Mọi endpoint admin kiểm tra phiên và vai trò, kể cả endpoint theo ID. |
| [Google Search Central: ProfilePage](https://developers.google.com/search/docs/appearance/structured-data/profile-page) | Dữ liệu Person/ProfilePage cần phản ánh đúng nội dung trang. | Lưu tên, ảnh, mô tả và liên kết chính thống để tạo metadata; chỉ thêm structured data khi trang thực sự là hồ sơ cá nhân. |
| [CareerFoundry: UX portfolio examples](https://careerfoundry.com/en/blog/ux-design/ux-portfolio-examples-inspiration/) | Bài hướng dẫn khuyến nghị nêu bối cảnh, quy trình và kết quả dự án. | Mỗi dự án có `challenge`, `approach`, `outcome`, vai trò và ảnh; số liệu chỉ điền khi có bằng chứng. |
| [W3C WAI: alt decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/) | Ảnh có ý nghĩa cần mô tả phù hợp ngữ cảnh, ảnh trang trí có thể dùng alt rỗng. | Lưu `alt_text` trên media và kiểm tra trước khi xuất bản ảnh nội dung. |
| [Google Search Central: snippets](https://developers.google.com/search/docs/appearance/snippet) | Meta description nên mô tả riêng, đúng nội dung từng trang. | Hồ sơ và dự án có trường SEO riêng, dùng nội dung thực khi không có giá trị ghi đè. |

## Phạm vi dữ liệu

| Bảng | Vai trò | Dữ liệu hiện có tương ứng |
| --- | --- | --- |
| `portfolio_profile` | Một hồ sơ: họ tên, tên hiển thị, vai trò, giới thiệu, tiểu sử, email, địa điểm, ảnh, CV, SEO | `name`, `role`, `intro`, `about`, `email`, `location` |
| `site_settings` | Copy của hero và lời dẫn từng phần | Các chuỗi đang hard-code ở `app/page.tsx` |
| `projects` | Dự án với slug, nội dung, năm, URL, ảnh bìa, trạng thái, thứ tự | `projects` |
| `media_assets`, `project_media` | Metadata file và gallery ảnh dự án | Ảnh hiện ở `public/images` |
| `skills`, `project_skills` | Công nghệ/kỹ năng có thể gắn nhiều dự án | Chưa có |
| `services`, `process_steps`, `faqs` | Danh sách có thứ tự và cờ công khai | `services`, `process`, `questions` |
| `experiences`, `social_links` | Kinh nghiệm và liên kết nghề nghiệp | Chưa có |
| `contact_messages` | Tin nhắn liên hệ, trạng thái xử lý | Chưa có form; hiện dùng `mailto:` |

Không lưu mật khẩu admin trong các bảng nội dung. Nên dùng nhà cung cấp đăng nhập hoặc thư viện auth có phiên bảo mật; danh sách email/ID được cấp quyền admin là cấu hình riêng. Nếu sau này cần nhiều biên tập viên, thêm bảng `admin_members` liên kết ID từ auth provider và audit log.

### Quan hệ chính

```mermaid
erDiagram
  portfolio_profile }o--o| media_assets : portrait_resume
  site_settings }o--o| media_assets : hero
  projects }o--o| media_assets : cover
  projects ||--o{ project_media : has
  media_assets ||--o{ project_media : used_in
  projects ||--o{ project_skills : uses
  skills ||--o{ project_skills : tagged
```

**Quy tắc xuất bản:** chỉ `projects.status = 'published'` với `published_at` được trả ra công khai; các bảng danh sách dùng `is_public = true`. `contact_messages` không bao giờ xuất hiện trong API công khai. Thứ tự lấy từ `sort_order` rồi ID để có kết quả ổn định. Timestamp lưu UTC qua `TIMESTAMPTZ`; chỉ đổi múi giờ tại giao diện.

## API cần có

Các endpoint công khai chỉ trả trường đã chọn, không trả bản nháp hay metadata nội bộ. Đọc trang chủ có thể dùng hàm server chung với API, không cần gọi `/api` qua HTTP.

| Method và đường dẫn | Quyền | Mục đích |
| --- | --- | --- |
| `GET /api/v1/profile` | Công khai | Hồ sơ, liên kết, nội dung phần đầu, SEO |
| `GET /api/v1/projects?limit=&cursor=` | Công khai | Danh sách dự án đã xuất bản, phân trang |
| `GET /api/v1/projects/{slug}` | Công khai | Chi tiết dự án đã xuất bản, ảnh, kỹ năng |
| `GET /api/v1/content` | Công khai | Dịch vụ, quy trình, FAQ, kinh nghiệm công khai |
| `POST /api/v1/contact` | Công khai, giới hạn tần suất | Nhận tin nhắn; kiểm tra độ dài, email, chống spam; trả `201` hoặc `202` |
| `GET /api/admin/overview` | Admin | Số dự án nháp/xuất bản, số tin mới |
| `GET/PATCH /api/admin/profile` | Admin | Xem/sửa hồ sơ và settings |
| `GET/POST /api/admin/projects` | Admin | Danh sách gồm bản nháp, tạo mới |
| `GET/PATCH/DELETE /api/admin/projects/{id}` | Admin | Sửa, lưu trữ hoặc xóa theo chính sách |
| `POST /api/admin/projects/{id}/publish` | Admin | Kiểm tra dữ liệu bắt buộc rồi đặt trạng thái xuất bản |
| `GET/POST/PATCH/DELETE /api/admin/{services,skills,experiences,social-links,faqs,process-steps}` | Admin | Quản lý danh sách và thứ tự |
| `POST /api/admin/media` | Admin | Cấp URL upload có thời hạn; lưu metadata sau khi xác minh file |
| `GET/PATCH /api/admin/messages[/{id}]` | Admin | Hộp thư và trạng thái xử lý; không có API công khai đọc |

Định dạng lỗi đề xuất: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {} } }`; `400` cho input sai, `401` chưa đăng nhập, `403` thiếu quyền, `404` không tồn tại/không công khai, `409` trùng slug, `429` quá giới hạn. Ghi dữ liệu dùng validation phía server và truy vấn tham số hóa. Không cho client đặt tùy ý `status`, `published_at`, `storage_key` hay trường quản trị khác qua thao tác sửa hồ sơ thông thường.

## Trang admin và lộ trình

1. **Nền dữ liệu:** chạy `db/migrations/001_portfolio.sql` trên PostgreSQL 14+; tạo kết nối chỉ dùng ở server. Điền hồ sơ thật, nhập các phần từ `content/site.ts` sau khi người sở hữu duyệt nội dung ví dụ.
2. **Đọc công khai:** tạo lớp dữ liệu có DTO, thay dần `content/site.ts`; giữ fallback tĩnh trong quá trình chuyển đổi. Tạo slug và trang chi tiết dự án. Cập nhật metadata từ hồ sơ thật.
3. **Quản trị:** tích hợp auth provider, bảo vệ cả trang `/admin` lẫn từng API/action; giao diện gồm Hồ sơ, Dự án, Nội dung, Media, Liên hệ. Có preview bản nháp, nút Xuất bản và xác nhận khi xóa.
4. **Liên hệ và vận hành:** thêm form nếu muốn thay `mailto:`, rate limit/CAPTCHA hoặc honeypot, thông báo email, retention và chức năng xóa tin; backup và kiểm thử khôi phục database.

### Kiểm tra trước khi mở công khai

- Người chưa đăng nhập không truy cập được `/api/admin/*`; public API không lộ draft, email người gửi hay đường dẫn lưu file riêng.
- Slug trùng, năm ngoài phạm vi, ngày kết thúc trước ngày bắt đầu, project thiếu `published_at` đều bị từ chối.
- Trạng thái xuất bản và thứ tự hiển thị đúng sau cập nhật; metadata theo hồ sơ thật.
- Tin liên hệ được giới hạn tốc độ và có chính sách xóa; kiểm tra truy cập trên từng ID.

## Trạng thái triển khai trong repo

Migration ở `db/migrations/001_portfolio.sql` đã được chạy trên Supabase project `MingKheng28's Project`, nhánh `main / Production`, ngày 2026-11-02. Xác minh trong `information_schema` trả về đủ 13 bảng (`contact_messages`, `experiences`, `faqs`, `media_assets`, `portfolio_profile`, `process_steps`, `project_media`, `project_skills`, `projects`, `services`, `site_settings`, `skills`, `social_links`) và `relrowsecurity = true` cho cả 13 bảng.

Migration được chạy từ SQL Editor vì Supabase MCP không cấp quyền thao tác project này. Do đó lần chạy này không ghi vào bảng migration history của Supabase; file SQL trong repo là bản lưu để quản lý. Các bảng hiện chưa có dữ liệu hồ sơ/dự án.

### Trạng thái triển khai admin và API

Route admin và public API đã được thêm trong ứng dụng Next.js. `/admin` chuyển đến `/admin/login`; đăng nhập ưu tiên `ADMIN_USER`, `ADMIN_PASSWORD`, lưu phiên admin được mã hóa trong cookie `HttpOnly`, và dùng `AUTH_SECRET`. Dashboard có danh mục endpoint, số liệu tổng quan, trình quản lý JSON cho hồ sơ, cài đặt, dự án, nhóm, kỹ năng, dịch vụ, quy trình, kinh nghiệm, liên kết, FAQ và tin nhắn. API media hiện chỉ đọc vì chưa có cấu hình Storage.

Admin và public API truy vấn Supabase qua server bằng `SUPABASE_SECRET_KEY` (hoặc `SUPABASE_SERVICE_ROLE_KEY` cũ), vì các bảng đang bật RLS và không có policy công khai. Data provider đọc hồ sơ, dự án, kỹ năng, kinh nghiệm, dịch vụ, quy trình, liên kết và FAQ; nội dung trong `content/site.ts` được dùng nếu cấu hình database chưa sẵn sàng. Khóa server trong môi trường hiện tại đã được kiểm tra nhưng Supabase trả HTTP 401, nên cần thay bằng khóa server hợp lệ của cùng project trước khi dashboard thao tác dữ liệu.
