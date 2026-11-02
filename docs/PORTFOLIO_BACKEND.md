# Nghiên cứu nghiệp vụ và thiết kế backend portfolio

## Hiện trạng và mục tiêu

Ứng dụng dùng Next.js App Router với nội dung portfolio kết hợp giữa cấu hình giao diện và PostgreSQL. Danh sách/chi tiết tác phẩm đọc từ public repository; admin quản lý hồ sơ, dự án, nhóm, media và các mục nội dung qua API có xác thực. Đây là portfolio **một chủ sở hữu**, có bản nháp, xuất bản và sắp xếp nội dung; không có tài khoản công chúng, thương mại điện tử hay đa người thuê.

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
| `portfolio_lanyard` | Một thẻ trên Home: tên trường, loại thẻ, chủ thẻ, khoa, ngành, mã số, niên khóa, ảnh chân dung và logo | Mặt thẻ lanyard ở phần mở đầu portfolio |
| `site_settings` | Copy của hero và lời dẫn từng phần | Các chuỗi đang hard-code ở `app/page.tsx` |
| `projects` | Dự án với slug, nội dung, năm, URL, ảnh bìa, trạng thái, thứ tự | `projects` |
| `media_assets`, `project_media` | Metadata file và gallery ảnh dự án | 16 ảnh từ `docs/arts/` trong bucket private, gắn với 16 bản nháp |
| `skills`, `project_skills` | Công nghệ/kỹ năng có thể gắn nhiều dự án | Schema đã tạo; chưa có dữ liệu |
| `project_translations`, `project_group_translations`, `media_asset_translations`, `project_media_translations` | Nội dung tiếng Việt/Anh, tiêu đề và alt/caption theo ngôn ngữ | Bắt đầu từ nội dung tiếng Việt hiện có |
| `project_artwork_details`, `artwork_seed_sources` | Metadata tác phẩm, xác nhận quyền và nguồn nhập idempotent | Có 16 tác phẩm draft, quyền chưa xác minh và 16 nguồn seed |
| `media_upload_intents` | Phiên upload có thời hạn, dùng để xác thực tệp trước khi lưu metadata | Schema đã tạo; phát sinh theo phiên upload |
| `services`, `process_steps`, `faqs` | Danh sách có thứ tự và cờ công khai | `services`, `process`, `questions` |
| `experiences`, `social_links` | Kinh nghiệm và liên kết nghề nghiệp | Schema đã tạo; nội dung quản lý trong admin |
| `contact_messages` | Tin nhắn liên hệ, trạng thái xử lý | Có form/API; dữ liệu quản lý trong admin |

Không lưu mật khẩu admin trong các bảng nội dung. Nên dùng nhà cung cấp đăng nhập hoặc thư viện auth có phiên bảo mật; danh sách email/ID được cấp quyền admin là cấu hình riêng. Nếu sau này cần nhiều biên tập viên, thêm bảng `admin_members` liên kết ID từ auth provider và audit log.

### Quan hệ chính

```mermaid
erDiagram
  portfolio_profile }o--o| media_assets : portrait_resume
  portfolio_lanyard }o--o| media_assets : portrait_logo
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
| `GET /api/v1/lanyard` | Công khai | Nội dung thẻ và URL mặt trước/mặt sau |
| `GET /api/v1/lanyard/card.svg?side={front,back}` | Công khai | Artwork thẻ SVG được dựng từ dữ liệu đã lưu |
| `GET /api/v1/projects?limit=&cursor=` | Công khai | Danh sách dự án đã xuất bản, phân trang |
| `GET /api/v1/projects/{slug}` | Công khai | Chi tiết dự án đã xuất bản, ảnh, kỹ năng |
| `GET /api/v1/project-groups` | Công khai | Nhóm dự án đang hiển thị |
| `GET /api/v1/content` | Công khai | Năng lực, dịch vụ, quy trình, kinh nghiệm, FAQ và liên kết |
| `GET /api/v1/media/{assetId}` | Công khai | Ảnh đang được gắn với dự án đã xuất bản hoặc thẻ lanyard |
| `POST /api/v1/contact` | Công khai, giới hạn tần suất | Nhận tin nhắn; kiểm tra độ dài, email, chống spam; trả `201` hoặc `202` |
| `GET /api/admin/overview` | Admin | Số dự án nháp/xuất bản, số tin mới |
| `POST /api/admin/auth/login` · `GET /api/admin/auth/session` · `POST /api/admin/auth/logout` | Admin | Tạo, kiểm tra và kết thúc phiên |
| `GET/PATCH /api/admin/lanyard` | Admin | Chỉnh sửa thông tin, ảnh chân dung và logo trên thẻ |
| `GET/POST /api/admin/{resource}` | Admin | Đọc danh sách hoặc tạo mục nội dung |
| `GET/PATCH /api/admin/{resource}` | Admin | Đọc hoặc cập nhật hồ sơ/cài đặt đơn |
| `GET/PATCH/DELETE /api/admin/{resource}/{id}` | Admin | Quản lý bản ghi nội dung theo ID |
| `GET/POST /api/admin/projects` | Admin | Danh sách gồm bản nháp, tạo mới |
| `GET/PATCH/DELETE /api/admin/projects/{id}` | Admin | Sửa, lưu trữ hoặc xóa theo chính sách |
| `POST /api/admin/projects/{id}/{publish,unpublish,rights-approval}` · `PUT /api/admin/projects/{id}/media` | Admin | Vòng đời xuất bản, quyền artwork và ảnh dự án |
| `GET/POST /api/admin/project-groups` · `GET/PATCH/DELETE /api/admin/project-groups/{id}` | Admin | Quản lý nhóm dự án |
| `POST /api/admin/media/uploads` · `POST /api/admin/media/uploads/complete` | Admin | Cấp lượt tải, xác minh ảnh và lưu metadata |
| `GET/PATCH/DELETE /api/admin/media/{id}` | Admin | Xem/sửa alt text hoặc xóa ảnh chưa được sử dụng |

Định dạng lỗi đề xuất: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {} } }`; `400` cho input sai, `401` chưa đăng nhập, `403` thiếu quyền, `404` không tồn tại/không công khai, `409` trùng slug, `429` quá giới hạn. Ghi dữ liệu dùng validation phía server và truy vấn tham số hóa. Không cho client đặt tùy ý `status`, `published_at`, `storage_key` hay trường quản trị khác qua thao tác sửa hồ sơ thông thường.

## Trang admin và lộ trình

1. **Nền dữ liệu:** migrations `001_portfolio.sql`, `002_project_groups.sql` và `20261102112828_arts_catalog_and_seed_api.sql` đã được áp dụng trên PostgreSQL 17 của Supabase. Kết nối pooled chỉ dùng ở server. Điền hồ sơ và nội dung thật từ trang admin sau khi chủ sở hữu duyệt.
2. **Đọc công khai:** tạo lớp dữ liệu có DTO, thay dần `content/site.ts`; giữ fallback tĩnh trong quá trình chuyển đổi. Tạo slug và trang chi tiết dự án. Cập nhật metadata từ hồ sơ thật.
3. **Quản trị:** tích hợp auth provider, bảo vệ cả trang `/admin` lẫn từng API/action; giao diện gồm Hồ sơ, Dự án, Nội dung, Media, Liên hệ. Có preview bản nháp, nút Xuất bản và xác nhận khi xóa.
4. **Liên hệ và vận hành:** form Home gửi vào hộp thư admin qua `/api/v1/contact`, có rate limit và honeypot. Còn có thể bổ sung thông báo email, retention và chức năng xóa tin; backup và kiểm thử khôi phục database.

### Kiểm tra trước khi mở công khai

- Người chưa đăng nhập không truy cập được `/api/admin/*`; public API không lộ draft, email người gửi hay đường dẫn lưu file riêng.
- Slug trùng, năm ngoài phạm vi, ngày kết thúc trước ngày bắt đầu, project thiếu `published_at` đều bị từ chối.
- Trạng thái xuất bản và thứ tự hiển thị đúng sau cập nhật; metadata theo hồ sơ thật.
- Tin liên hệ được giới hạn tốc độ và có chính sách xóa; kiểm tra truy cập trên từng ID.

## Trạng thái triển khai trong repo

Năm migration trong repo đã được áp dụng trên Supabase project `MingKheng28's Project`, khu vực `ap-northeast-1`, ngày 2026-11-02. Hai migration nền `001_portfolio.sql` và `002_project_groups.sql` được áp dụng thủ công, không nằm trong migration history. Ba migration nghệ thuật được ghi nhận trong history với version `20261102112828` (`arts_catalog_and_seed_api`), `20261102115756` (`media_upload_rate_limit_index`) và `20261102120134` (`lanyard_card_editor`). Database có 22 bảng trong schema `public`, cả 22 đều bật RLS. Migration artwork bổ sung bản dịch, metadata tác phẩm, nguồn seed, upload intents và các hàm API cho danh sách/chi tiết dự án.

Seed từ `docs/arts/` đã tạo 16 project dạng `product` draft, 4 nhóm, 16 media metadata, 16 tham chiếu gallery và 16 object trong bucket `portfolio-private`. Tất cả 16 bản ghi có `rights_status = 'unverified'`, `featured = false`, `published_at = null`; chưa có tác phẩm nào public. Có ảnh nguồn mang dấu nhận diện bên thứ ba, nên chúng tiếp tục nằm trong Storage private cho tới khi quyền sử dụng được xác nhận.

### Trạng thái triển khai admin và API

Route admin và public API đã được thêm trong ứng dụng Next.js. `/admin` chuyển đến `/admin/login`; đăng nhập kiểm tra `ADMIN_USER` và `ADMIN_PASSWORD` trên server rồi lưu phiên AES-GCM mã hóa trong cookie `HttpOnly` bằng `AUTH_SECRET`, có thời hạn 8 giờ. Thay đổi một trong hai credential sẽ vô hiệu phiên cũ. Sidebar đi theo các phần Home, có form theo kiểu dữ liệu thay cho editor JSON, trang quản trị thẻ lanyard có ảnh xem trước và thư viện media. Ảnh thẻ tải qua upload intent có thời hạn, lưu trong bucket private và chỉ được API public phục vụ khi đang được gắn trên thẻ. Form liên hệ Home lưu tin qua `/api/v1/contact`; admin có thể xem và đổi trạng thái tin. API ghi đều kiểm tra phiên admin. Audit duyệt quyền artwork và upload dùng username từ phiên server làm actor label; các cột audit, upload rate-limit index và bảng `portfolio_lanyard` đã áp dụng qua các migration được ghi trong history.

Admin và public API đọc/ghi PostgreSQL qua `DATABASE_URL` lấy trong **Supabase Dashboard → Connect → Transaction pooler**. Chuỗi này chỉ dùng trên server; cần giữ nguyên host, username và port do Supabase cấp. Supabase URL và publishable/secret API key không thay thế cho chuỗi PostgreSQL; secret key chỉ được dùng ở server cho Storage. Các API artwork/dự án và repository được mô tả chi tiết trong `docs/TASK_ARTS_PROJECTS_API_SEED.md`.

`pnpm seed:arts` mặc định chỉ đối chiếu manifest với 16 file nguồn và không ghi database hoặc Storage. Chế độ `--apply` đã chạy có xác nhận target Production; lần đầu tạo 16 bản nháp, lần chạy lại tạo 0 và bỏ qua 16, không ghi đè nội dung.
