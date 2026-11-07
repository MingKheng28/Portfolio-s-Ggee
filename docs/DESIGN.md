# Nguyên tắc thiết kế

## Hướng hình ảnh

- Tham khảo chất liệu nhung burgundy, giấy ngà, ruy băng và ánh sáng mềm từ [Velvet Promise](https://velvetpromise.framer.website/); chuyển thành bố cục portfolio sáng, hiện đại và dễ đọc.
- Chỉ mượn palette, chất liệu và nhịp editorial. Không dùng chủ đề cưới, khung cổ điển hoặc chi tiết vàng làm điểm nhấn chính.
- Ảnh tĩnh vật được tạo riêng cho art direction của trang, không đại diện cho sản phẩm, khách hàng hay dự án thực tế.
- Hero dùng ảnh tĩnh vật toàn vùng với khoảng giấy ngà sáng ở bên trái; thẻ portfolio 3D và dây đeo nằm trực tiếp trên cùng cảnh, không có stage/panel riêng. Ảnh nền sản xuất là `public/images/lanyard-hero-still-life.jpg`.
- Thẻ 3D có tỷ lệ dọc gần 54:86, có thể lật bằng kéo, chạm, Enter hoặc phím cách; trạng thái focus có viền rõ. Chuyển động dừng khi thẻ ổn định, tôn trọng `prefers-reduced-motion` và chỉ chạy khi nằm trong vùng nhìn.
- Dây đeo là dải satin wine liên tục, không chữ, có đường may mảnh và các cúc áo minh họa lớn hơn bề rộng dây, căn thẳng hàng theo chiều dài. Đây là artwork tùy biến cho portfolio, không đại diện cho hệ nhận diện chính thức của trường.

## Màu sắc và chữ

| Token | Giá trị | Vai trò |
|---|---|---|
| `--color-wine` | `#580F25` | Tiêu đề, vùng nền đậm và điều hướng |
| `--color-cherry` | `#C51E3A` | CTA, liên kết và điểm nhấn |
| `--color-ivory` | `#FAF7F3` | Nền chính |
| `--color-blush` | `#F1E3E5` | Nền xen kẽ |
| `--color-ink` | `#28171D` | Nội dung chính |

- Dùng Newsreader cho tiêu đề editorial và Manrope cho nội dung, cả hai tải bằng `next/font` với bộ ký tự tiếng Việt.
- Giữ tương phản rõ, chiều dài dòng vừa phải và hỗ trợ `prefers-reduced-motion`.

## Tài nguyên và nội dung

- Ảnh tĩnh vật trong gallery nằm ở `public/images/portfolio-materials.jpg` và `public/images/portfolio-closing.jpg`; props alpha parallax nằm ở `public/images/lanyard-prop-glass-bloom.png` và `public/images/lanyard-prop-satin-ribbon.png`.
- Texture mặt trước, mặt sau, dây đeo và ảnh chân dung tùy chọn được cấu hình trong `site.lanyard` và lưu/tham chiếu từ `public/images/lanyard-card-front.svg`, `lanyard-card-back.svg` và `lanyard-strap.svg`. Bộ cúc áo tách nền nằm ở `public/images/lanyard-buttons-atlas.png` và được gắn thẳng hàng theo chiều dài dây. `portraitImage` để trống cho đến khi có ảnh thật.
- Ảnh nội dung dùng `next/image`, kích thước khung được xác định trước; ảnh tĩnh vật trang trí không được dùng làm bằng chứng dự án.
- Nội dung cá nhân nằm trong `src/features/portfolio/content/site.ts`; chỉ xuất bản thông tin đã được xác minh.
