# Portfolio cá nhân

Website portfolio cá nhân xây dựng bằng Next.js App Router, React và TypeScript. Mục tiêu hiện tại là trình bày hồ sơ, năng lực, dự án và cách liên hệ trong một trải nghiệm gọn, ưu tiên tiếng Việt và hoạt động tốt trên điện thoại.

## Chạy dự án

    pnpm install
    pnpm dev

Mở http://localhost:3000.

## Cá nhân hóa nội dung

Nội dung ban đầu được đặt trong **src/features/portfolio/content/site.ts**. Thay các trường hồ sơ bằng thông tin đã xác minh; thêm dự án thật vào danh sách projects. Danh sách đang để trống có chủ ý để website không xuất bản tên dự án, số liệu hoặc thành tích minh họa như dữ liệu thật.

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

Migration PostgreSQL hiện có được ghi nhận là đã áp dụng vào Supabase production trong **docs/PORTFOLIO_BACKEND.md**. Dự án có giao diện admin tại `/admin`, đăng nhập bằng `ADMIN_USER` và `ADMIN_PASSWORD`, API đọc công khai, API quản trị nội dung và API nhận liên hệ. Các trang portfolio đọc hồ sơ, dự án và nội dung từ Supabase phía server khi kết nối được; `src/features/portfolio/content/site.ts` làm nội dung dự phòng.

Sao chép các biến trong **.env.example** vào `.env`, thay tất cả giá trị mẫu, rồi chạy `pnpm dev`. Cần cấu hình `SUPABASE_SECRET_KEY` (hoặc khóa cũ `SUPABASE_SERVICE_ROLE_KEY`) hợp lệ để dashboard đọc/ghi dữ liệu và các public API truy vấn database. Khóa này chỉ được dùng ở server; không đưa khóa bí mật vào biến `NEXT_PUBLIC_*` hoặc mã trình duyệt. Hồ sơ, cài đặt và nội dung cần có dữ liệu trong các bảng tương ứng trước khi API trả về nội dung.

## Tài liệu dự án

- **docs/KE_HOACH_PORTFOLIO.md** — roadmap chính và tiêu chí nghiệm thu.
- **docs/PORTFOLIO_BACKEND.md** — đánh giá schema, mô hình dữ liệu và hợp đồng API đề xuất.
- **docs/DESIGN.md** — nguyên tắc giao diện và tùy biến.
