# Task: Redesign giao diện và bổ sung hình ảnh cho Cherry Portfolio

## Mục tiêu

Redesign giao diện của portfolio hiện có để sáng, nổi bật và mượt hơn; thay font chưa phù hợp; tạo thêm ảnh theo bảng màu cherry/burgundy; làm trải nghiệm responsive và có chất editorial. Triển khai trực tiếp trên dự án Next.js hiện có, không tạo website mới và không mở rộng thành hệ thống backend/CMS.

## Quy tắc lưu tài liệu

Tài liệu này và mọi tài liệu được tạo/cập nhật cho dự án phải nằm trong `D:\portfolio_gee\docs\`. Không lưu tài liệu dự án ở ngoài repository.

## Hiện trạng source đã khảo sát

- Next.js 15, React 19, TypeScript; lệnh dự án gồm `pnpm dev`, `pnpm typecheck` và `pnpm build`.
- Ứng dụng hiện là một trang tại `/`. Trang `app/page.tsx` render Header, hero, introduction, story/about, work, services, process, gallery, contact, FAQ, closing và Footer. Chưa có route dự án riêng.
- Component dùng chung nằm ở `components/Header.tsx`, `components/Footer.tsx` và `components/ProjectCard.tsx`. Phần lớn section markup đang nằm trực tiếp trong `app/page.tsx`.
- Nội dung nằm trong `content/site.ts`. Tên, email, vai trò, tiểu sử và bốn project Maison, Forma, Noir, Aster là dữ liệu ví dụ; `README.md` nói rõ chúng là illustrative. Không xem các giá trị này là dữ kiện cá nhân đã xác thực.
- `public/images/hero-velvet.png` là ảnh hiện hữu duy nhất, dung lượng khoảng 2,4 MB; đang được dùng làm background cho hero và process. About và artwork trong project cards/gallery hiện phần lớn là hình khối CSS.
- CSS tập trung trong `app/globals.css`. Font được tải qua Google Fonts `@import`: Instrument Serif và Inter. Bảng màu hiện tại gồm burgundy đậm `#8F1730`, `#3C0715`, `#26060D`; kem `#F5E9D5`, `#F6EAD7`; chữ `#48252B`; điểm nhấn vàng `#C3A06B`.
- Trang và copy hiện là tiếng Anh (`<html lang="en">`). Task này tập trung vào thiết kế; giữ ngôn ngữ/copy hiện có, không tự dịch hoặc viết lại toàn bộ nội dung. Font mới phải hiển thị đúng dấu tiếng Việt.
- Repo đang ở nhánh `develop`. Kiểm tra Git status trước khi làm và giữ mọi thay đổi sẵn có; không chạy reset/clean hoặc xóa hàng loạt.

## Tài liệu và file cần đọc

- `README.md`
- `docs/DESIGN.md`
- `docs/KE_HOACH_PORTFOLIO.md` — mục tiêu sản phẩm và nguyên tắc nội dung
- `app/page.tsx`
- `app/layout.tsx`
- `app/globals.css`
- `components/Header.tsx`, `components/Footer.tsx`, `components/ProjectCard.tsx`
- `content/site.ts`
- `public/images/hero-velvet.png`

## Bảng màu bắt buộc

Tạo semantic CSS tokens trong `app/globals.css` và thay bảng màu cũ bằng đúng các màu nền tảng sau:

| Vai trò | Token gợi ý | Giá trị |
|---|---|---|
| Màu chủ đạo — đỏ rượu vang sâu | `--color-wine` | `#580F25` |
| Điểm nhấn / CTA — đỏ cherry | `--color-cherry` | `#C51E3A` |
| Nền chính — trắng ngà | `--color-ivory` | `#FAF7F3` |
| Nền section phụ — hồng phấn nhạt | `--color-blush` | `#F1E3E5` |
| Chữ chính — đen pha burgundy | `--color-ink` | `#28171D` |

Có thể thêm token cho chữ phụ, đường kẻ, hover và overlay trong cùng họ màu. Nền tổng thể ưu tiên trắng ngà; dùng blush để tạo nhịp; cherry dành cho CTA/điểm nhấn; wine dùng có chọn lọc cho vùng đậm. Tránh phủ màu tối lên phần lớn trang hoặc dùng màu vàng cũ làm điểm nhấn chính. Đảm bảo độ tương phản chữ, CTA và chữ đặt trên ảnh.

## Hướng nghệ thuật

Tham khảo [Velvet Promise — Framer](https://velvetpromise.framer.website/): ảnh tĩnh vật editorial, chất liệu nhung burgundy, giấy màu kem, ruy băng, ánh sáng mềm và nhịp kể chuyện qua nhiều phần. Dự án đã có ảnh velvet tại `public/images/hero-velvet.png`; dùng nó để hiểu hướng hiện tại và quyết định có tối ưu/thay thế không.

Chuyển tinh thần đó sang portfolio cá nhân sáng và hiện đại hơn: chất liệu nhung/lụa burgundy, giấy ngà, ruy băng cherry, cánh hoa hoặc props gốm/acrylic màu trong palette, ánh sáng có chiều sâu và bố cục có khoảng thở. Ảnh tạo cảm xúc nhưng nội dung và CTA vẫn rõ ràng.

Chỉ mượn chất liệu, ánh sáng, palette và nhịp thị giác. Không sao chép nguyên layout/asset; không dùng nội dung cưới, nhẫn, RSVP, tên nhân vật hoặc khung vàng cổ điển. Không tạo ảnh giả làm chân dung chủ portfolio, sản phẩm thật, ảnh chụp màn hình giao diện hay bằng chứng dự án.

## Phạm vi triển khai

### 1. Bố cục và phân cấp

- Thiết kế lại hero và cách dùng ảnh hiện tại. Ảnh cần làm nổi bật nhận diện, còn headline/role/CTA phải đọc rõ ở desktop lẫn mobile; chọn crop, vị trí chữ và overlay phù hợp.
- Tạo nhịp giữa các section bằng nền ivory/blush, khoảng trắng, đường nét và bố cục editorial. Tránh lặp một kiểu card cho toàn trang.
- Rà soát header, footer, project cards, gallery, FAQ, contact và closing để chúng cùng một hệ thiết kế.
- Header hiện ẩn navigation ở màn hình nhỏ. Bổ sung điều hướng mobile gọn, dễ hiểu, thao tác được bằng bàn phím; không để người dùng mất đường tới các section.
- Giữ phạm vi một trang portfolio. Không tự tạo route project detail, backend hoặc CMS.
- Không để section rỗng khi một danh sách trong `content/site.ts` không có phần tử: ẩn section phù hợp hoặc trình bày empty state có chủ đích.

### 2. Typography

- Thay cặp Instrument Serif + Inter bằng cặp display serif và sans-serif có cá tính, hợp với editorial/cherry, vẫn rõ và dễ đọc.
- Kiểm tra glyph tiếng Việt thực tế, gồm `ă â ê ô ơ ư đ`. Không chọn font chỉ dựa trên hình dáng Latin.
- Tạo font variables; tinh chỉnh cỡ chữ, line-height, chiều dài dòng và tracking theo breakpoint. Không giãn chữ quá mức ở đoạn dài.
- Ưu tiên cơ chế font phù hợp với Next.js như `next/font` thay cho CSS `@import`. Tránh thêm dependency không cần thiết.

### 3. Tự tạo và tối ưu ảnh

- Dùng ImageGen để tạo bộ ảnh riêng, đồng nhất về palette, ánh sáng và chất liệu. Không lấy ảnh stock ngẫu nhiên hoặc trích ảnh của trang tham khảo làm asset sản phẩm.
- Tạo tối thiểu 3 ảnh mới có mục đích khác nhau: ảnh hero ngang có khoảng trống cho chữ; ảnh tĩnh vật/cận cảnh cho about hoặc gallery; ảnh nền/closing có texture khác nhưng cùng art direction.
- Ảnh dùng burgundy/cherry/ivory/blush làm màu chính; không có chữ, logo hoặc watermark. Không tạo chân dung giả, mock screenshot hoặc hình minh họa được trình bày như thành quả dự án thật.
- Lưu ảnh website sử dụng trong `public/images/` (có thể tổ chức thư mục con `portfolio/`), tên file mô tả nội dung. Xuất WebP/AVIF khi pipeline hỗ trợ; kích thước hợp lý, crop có chủ đích. Tối ưu hoặc thay `hero-velvet.png` nếu tiếp tục sử dụng vì file hiện tại khoảng 2,4 MB.
- Dùng Next Image cho ảnh nội dung; background CSS chỉ dùng cho texture/trang trí. Ảnh trang trí phải bị bỏ qua bởi screen reader; ảnh mang thông tin cần alt text đúng ngữ cảnh. Giữ kích thước/khung ảnh ổn định để tránh layout shift.
- Chỉ giữ các bản ảnh cần cho website; không đưa nhiều bản xuất trùng lặp dung lượng lớn vào repo.

### 4. Tương tác và chuyển động

- Làm hover, focus và chuyển trạng thái mượt, ngắn, tinh tế; có thể dùng đổi màu, dịch nhẹ hoặc zoom ảnh rất nhẹ.
- Không thêm autoplay, animation nặng, parallax gây khó đọc hoặc hiệu ứng làm chậm cuộn.
- Tôn trọng `prefers-reduced-motion`. Focus-visible phải rõ; thao tác chính dùng được bằng bàn phím.

### 5. Responsive và accessibility

- Rà soát ở 320, 375, 768, 1024 và 1440 px.
- Không có tràn ngang, chữ bị cắt, CTA chồng lấn hoặc crop mất điểm chính của ảnh.
- Duy trì HTML semantic, thứ bậc heading, nhãn điều hướng, contrast đủ dùng, alt text đúng và focus dễ thấy.
- Navigation ẩn trên mobile hiện tại phải có giải pháp thay thế truy cập được.

## Giới hạn dữ liệu và kiến trúc

- Không tự tạo tên, email, vai trò, tiểu sử, kết quả, khách hàng, năm hoặc link mới.
- Nội dung đang có là dữ liệu minh họa được README ghi rõ. Không biến nội dung minh họa thành tuyên bố cá nhân đã xác thực; không thêm project, số liệu hay case study giả.
- Ảnh mới chỉ làm art direction/trang trí, không giả làm ảnh chụp sản phẩm hoặc bằng chứng công việc.
- Giữ nội dung tập trung trong `content/site.ts`. Có thể tách section từ `app/page.tsx` thành component nếu giúp code dễ bảo trì; không cần refactor toàn bộ dự án ngoài phạm vi UI.
- Không thay đổi database, migration, Supabase, auth, API hoặc luồng lưu dữ liệu.

## File dự kiến có thể cần sửa

- `app/globals.css` — tokens, typography, layout, tương tác và responsive
- `app/layout.tsx` — font, metadata hoặc document language nếu cần
- `app/page.tsx` — bố cục và section; có thể tách component khi cần
- `components/Header.tsx`, `components/Footer.tsx`, `components/ProjectCard.tsx`
- `content/site.ts` — chỉ khi cần xử lý danh sách rỗng; không thêm dữ liệu cá nhân giả
- `public/images/*` — ảnh mới đã tối ưu, cùng ảnh hiện có nếu được giữ lại

Không sửa file chỉ vì nó được liệt kê; giới hạn thay đổi ở visual redesign và xử lý cần thiết cho ảnh.

## Tiêu chí nghiệm thu

- [ ] Năm màu chỉ định được định nghĩa thành token và dùng nhất quán; trang sáng, nổi bật hơn hiện trạng.
- [ ] Typography mới có cá tính, đọc tốt, hỗ trợ dấu tiếng Việt.
- [ ] Hero và các section có ảnh tĩnh vật tự tạo; có ít nhất 3 ảnh mới được tích hợp hợp lý.
- [ ] Một trang portfolio từ header tới footer có hệ thiết kế thống nhất; không phát sinh route hoặc tính năng ngoài phạm vi.
- [ ] Dịch vụ, project, process và FAQ xử lý danh sách rỗng hợp lý; không xuất hiện nội dung/ảnh giả làm bằng chứng.
- [ ] Ảnh được tối ưu, có alt phù hợp hoặc được đánh dấu trang trí đúng cách, không gây layout shift đáng kể.
- [ ] Hover/focus/scroll tinh tế, có hỗ trợ `prefers-reduced-motion`.
- [ ] Không tràn ngang hay vỡ bố cục ở các kích thước đã nêu; mobile navigation và CTA thao tác được bằng bàn phím.
- [ ] `pnpm typecheck` và `pnpm build` chạy thành công; nếu môi trường chặn lệnh, ghi rõ lệnh và nguyên nhân.
- [ ] Bàn giao tóm tắt các file thay đổi, ảnh được tạo, quyết định thiết kế và kết quả kiểm tra.

## Cách bắt đầu

1. Kiểm tra Git status và đọc các file/tài liệu nêu trên; giữ nguyên thay đổi có sẵn.
2. Chốt hướng bố cục và cặp font trước khi chỉnh CSS diện rộng.
3. Tạo ảnh theo cùng art direction, tối ưu và tích hợp vào hero/section phù hợp.
4. Triển khai palette, typography, section styling và mobile navigation; rà soát toàn trang ở desktop/mobile.
5. Chạy typecheck/build theo tiêu chí nghiệm thu và ghi kết quả bàn giao vào phản hồi cuối.