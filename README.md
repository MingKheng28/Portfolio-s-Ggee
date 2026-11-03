# Portfolio cá nhân

Website portfolio cá nhân xây dựng bằng Next.js App Router, React và TypeScript. Mục tiêu hiện tại là trình bày hồ sơ, năng lực, dự án và cách liên hệ trong một trải nghiệm gọn, ưu tiên tiếng Việt và hoạt động tốt trên điện thoại.

## Chạy dự án

    pnpm install
    pnpm dev

Mở http://localhost:3000.

## Cá nhân hóa nội dung

Copy giao diện và một phần nội dung trang chủ nằm trong **src/features/portfolio/**. Danh sách dự án/tranh đọc từ PostgreSQL; bản nháp được quản lý trong **/admin** và chỉ mục đã xuất bản mới xuất hiện trên trang công khai. Không dùng số liệu, thành tích hoặc thông tin khách hàng chưa được xác minh.

Giao diện tiếng Việt nằm trong **src/features/portfolio/content/copy.ts**. Chỉ thêm nội dung cá nhân khi đã có thông tin; không tạo số liệu, khách hàng hoặc kết quả thay cho chủ sở hữu.

## Cấu trúc

- **src/app/** — route Next.js, layout gốc, metadata, trang dự án và trang 404.
- **src/components/layout/** — header và footer dùng chung.
- **src/features/portfolio/** — mô hình hồ sơ, nội dung và các section của trang chủ.
- **src/features/projects/** — kiểu dữ liệu, truy xuất nội dung tĩnh, thẻ dự án và trang danh sách.
- **src/features/portfolio/content/** — dữ liệu hồ sơ cùng copy giao diện.
- **public/** — tài nguyên tĩnh được trang web sử dụng.
- **db/migrations/** — migration PostgreSQL; không sửa lại migration đã áp dụng.
- **docs/** — đặc tả nghiệp vụ, backend, thiết kế và roadmap.

## Dữ liệu và backend

Các migration nền `001_portfolio.sql` và `002_project_groups.sql` cùng sáu migration có version trong lịch sử `20261102112828_arts_catalog_and_seed_api.sql`, `20261102115756_media_upload_rate_limit_index.sql`, `20261102120134_lanyard_card_editor.sql`, `20261103011815_portfolio_certificates.sql` và `20261103100000_portfolio_home_config.sql` đã được áp dụng. Schema `public` có 25 bảng, tất cả đều bật RLS. Bảng `portfolio_certificates` quản lý thư viện chứng chỉ, bằng cấp và giấy khen dạng ảnh: admin tải ảnh qua upload intent hiện có, lưu trong bucket private, xuất bản qua `/admin/certificates`; gallery chỉ hiển thị ảnh đã xuất bản trên Home và `/api/v1/certificates`, không trả label hay metadata quản trị. Bảng `portfolio_home_sections` và `portfolio_navigation_items` lưu thứ tự/hiển thị section Home và menu header; quản trị tại `/admin/home` qua `/api/admin/home-config`, đọc công khai qua `/api/v1/home-config`. Seed từ `docs/arts/` đã tạo 16 bản ghi tranh dạng `product` draft, 4 nhóm, 16 media asset, 16 tham chiếu gallery và 16 object trong bucket private. Các bản nháp xem được trong **/admin**; chưa xuất hiện trên `/projects` công khai vì quyền sử dụng của ảnh chưa được xác minh và chưa có bản nào được xuất bản. Mở `/admin` để vào trang đăng nhập; thông tin đăng nhập lấy từ `ADMIN_USER` và `ADMIN_PASSWORD` trong `.env`, phiên được mã hóa bằng `AUTH_SECRET`. API public chỉ đọc nội dung đã xuất bản; API quản trị cần phiên admin hợp lệ.

Sao chép các biến trong **.env.example** vào `.env`, thay tất cả giá trị mẫu, rồi chạy `pnpm dev`. Database dùng PostgreSQL qua `DATABASE_URL` lấy ở Supabase Connect, chọn **Transaction pooler**; chuỗi kết nối chỉ được dùng trên server. `SUPABASE_SECRET_KEY` cũng chỉ ở server và được dùng cho Storage; không đưa khóa bí mật vào `NEXT_PUBLIC_*` hoặc mã trình duyệt. `pnpm seed:arts` chỉ chạy dry-run theo mặc định. Trước mỗi lần `--apply`, kiểm tra migration và target; Production chỉ chấp nhận khi người vận hành bật biến/cờ cho phép riêng và xác nhận đúng project ref.

## Tài liệu dự án

- **docs/KE_HOACH_PORTFOLIO.md** — roadmap chính và tiêu chí nghiệm thu.
- **docs/PORTFOLIO_BACKEND.md** — đánh giá schema, mô hình dữ liệu và hợp đồng API đề xuất.
- **docs/TASK_ARTS_PROJECTS_API_SEED.md** — đặc tả API, seed, admin UI và tiêu chí nghiệm thu cho artwork.
- **docs/TASK_CERTIFICATES_API.md** — đặc tả tính năng chứng chỉ: migration, API, media và gallery trên Home.
- **docs/DESIGN.md** — nguyên tắc giao diện và tùy biến.
