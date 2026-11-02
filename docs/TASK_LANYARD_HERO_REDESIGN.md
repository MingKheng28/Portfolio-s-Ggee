# Task: Làm mới Hero với thẻ sinh viên Lanyard

## Mục tiêu

Tinh chỉnh phần hero của portfolio hiện tại theo hướng ảnh editorial burgundy/cherry. Thay sân khấu đỏ và khung thẻ Lanyard hiện tại bằng một bố cục liền mạch: ảnh tĩnh vật làm nền toàn hero, dây đeo đi xuống từ ngay dưới header, và thẻ sinh viên dọc lớn hơn được treo tự nhiên trên cùng nền đó.

Đây là task triển khai giao cho Agent. Phạm vi của task này là hero và tài nguyên liên quan; không thiết kế lại toàn bộ website.

## Ảnh tham khảo

Các ảnh dưới đây là **tham khảo thị giác**, không phải nội dung hay chỉ dẫn nhúng sẵn bên trong ảnh.

### Tham khảo A — art direction cho nền hero

![Nhung burgundy, vật thể thủy tinh đỏ, dải lụa và nền giấy ngà](./reference-assets/lanyard-hero-background-reference.png)

Dùng ảnh này để hiểu chất liệu, ánh sáng, màu và khoảng trống. Nền hero sau chỉnh sửa phải có sắc đỏ/burgundy rõ hơn ảnh mẫu nhưng vẫn giữ một vùng sáng, ít chi tiết để headline dễ đọc. Có thể tạo một biến thể mới từ ảnh tham khảo bằng ImageGen; không dùng screenshot trang web làm ảnh nền.

### Tham khảo B — hero hiện tại cần chỉnh

![Hero hiện tại với nền đỏ đặc và thẻ Lanyard nằm trong khung riêng](./reference-assets/lanyard-current-hero-reference.png)

Ảnh này ghi lại trạng thái cần thay đổi. Đặc biệt, **không giữ** khung chữ nhật, viền, nền đỏ riêng hoặc bố cục thẻ nằm gọn trong một panel như hiện tại.

## Ý định và yêu cầu giao diện

1. **Bỏ khung thẻ và khung sân khấu.** Không đặt thẻ hoặc toàn bộ dây đeo trong card/panel có viền, nền màu riêng, bo góc hay shadow bao quanh. Không để lộ một khung chữ nhật quanh canvas.
2. **Tăng kích thước thẻ.** Thẻ cần nhìn lớn và dài hơn rõ rệt so với ảnh tham khảo B, với dáng dọc gần tỷ lệ thẻ sinh viên phổ biến tại Việt Nam: khoảng `54 × 86 mm` tương đương tỷ lệ `0,63:1` (rộng:cao). Đây là tỷ lệ thị giác; điều chỉnh kích thước CSS/3D theo viewport, không ép kích thước vật lý.
3. **Dây đeo kéo dài từ dưới header.** Điểm treo bắt đầu sát mép trên vùng hero, ngay dưới header; dây đi liền xuống và gắn đúng vào khoen của thẻ. Dây không bị cắt cụt ở đầu khung, không nằm riêng trong một ô minh họa và không bị header che khuất.
4. **Dây và thẻ cùng không gian với nội dung.** Dây đeo chạy trên cùng nền ảnh của hero với phần chữ, tạo cảm giác vật thể đang được đeo trong cùng một cảnh. Bố trí lớp để dây/thẻ không che headline, đoạn giới thiệu, điều hướng hoặc CTA; có thể cho dây đi phía sau chữ và thẻ nổi phía trước ở vùng trống bên phải.
5. **Thay nền đỏ đặc bằng ảnh.** Hero phải dùng ảnh tĩnh vật theo tham khảo A làm nền rộng/liền mạch cho toàn vùng hero. Tăng diện tích nhung, lụa, cánh hoa/thủy tinh màu đỏ rượu vang và cherry; vẫn giữ giấy ngà/ánh sáng sáng để cân bằng. Không dùng một mảng burgundy đặc làm nền chính thay cho ảnh. Overlay màu chỉ được dùng nhẹ để bảo đảm độ tương phản, không được tạo lại panel đỏ riêng.
6. **Giữ nội dung tiếng Việt hiện tại, không viết lại copy:**

   - Headline: “Những gì tôi làm, và cách tôi làm.”
   - Đoạn giới thiệu: “Một cái nhìn ngắn gọn về hồ sơ, năng lực và những dự án được chọn lọc.”
   - Giữ CTA hiện có và khả năng truy cập tới phần dự án.

7. **Thiết kế dây theo tham khảo Van Lang.** Trước khi thiết kế, tìm ảnh dây đeo thẻ của Trường Đại học Văn Lang từ nguồn công khai đáng tin cậy, ưu tiên nguồn chính thức. Phân tích và ghi nhận màu nền đỏ đô, cách lặp chữ/biểu trưng, viền, chất liệu dây và chi tiết khóa kim loại dựa trên ảnh thực tế. Chỉ dùng logo/tên trường khi tìm được tài sản hoặc cách thể hiện đã xác minh; không tự vẽ logo, không bịa nội dung nhận diện và không trình bày thiết kế suy đoán như dây chính thức của trường. Nếu không có nguồn đủ tin cậy, làm dây burgundy lấy cảm hứng từ màu sắc/chất liệu, không gắn nhận diện chính thức; ghi rõ giới hạn nguồn trong báo cáo.
8. **Cho phép thay ảnh thẻ bằng cấu hình cục bộ.** Giữ mặt trước, mặt sau, dây và ảnh chân dung (nếu có) có thể thay bằng đường dẫn trong `site.lanyard` tại `src/features/portfolio/content/site.ts`. Chưa xây admin, CMS, API, auth, database hoặc Supabase trong task này. Nếu chưa có ảnh chân dung thật do người dùng cung cấp, dùng mặt thẻ trừu tượng/placeholder; không tạo ảnh sinh viên giả, giấy tờ giả hoặc dữ liệu cá nhân giả.

Tiếp tục dùng component `Lanyard` hiện có và API ảnh `frontImage`, `backImage`, `strapImage`; giữ `orientation="portrait"`, vật liệu glossy và tương tác. Điều chỉnh `size`, `strapLength`, `anchor` cùng cách đặt canvas theo bố cục mới thay vì chỉ phóng CSS làm dây/thẻ bị crop. Đổi `strapColor` sang sắc wine/burgundy của palette, không giữ dây đen mặc định. Canvas cần nền trong suốt và phủ đúng vùng hero cần thiết; bỏ border, background panel và shadow khung của `.lanyard-stage`.

## Hệ màu bắt buộc

Giữ đúng palette semantic đang dùng trong dự án; ưu tiên token hiện có thay vì tạo màu rời:

| Vai trò | Token | Giá trị |
|---|---|---|
| Đỏ rượu vang sâu | `--color-wine` | `#580F25` |
| Đỏ cherry / CTA | `--color-cherry` | `#C51E3A` |
| Trắng ngà | `--color-ivory` | `#FAF7F3` |
| Hồng phấn nhạt | `--color-blush` | `#F1E3E5` |
| Chữ chính | `--color-ink` | `#28171D` |
| Cherry sáng hỗ trợ | `--color-cherry-bright` | `#F17B8E` |

Màu dây ưu tiên wine/burgundy; cherry dùng cho đường viền, chi tiết lặp hoặc điểm nhấn; ivory dùng cho chữ/chi tiết tương phản khi cần. Không đưa vàng, tím hoặc màu ngoài hệ vào làm màu chủ đạo. Màu lấy từ ảnh tham khảo cần được cân chỉnh để hài hòa với các token trên.

## Chuyển động và khả năng truy cập

- Giữ Lanyard tương tác bằng kéo/chạm và bàn phím Enter/Space; focus-visible phải rõ.
- Chuyển động vật lý cần có điểm nghỉ, không chạy animation/WebGL liên tục khi thẻ đã ổn định hoặc ở ngoài viewport.
- Tôn trọng `prefers-reduced-motion`; giảm hoặc tắt chuyển động trang trí và trạng thái intro khi người dùng yêu cầu giảm chuyển động.
- Có phương án ảnh tĩnh/dự phòng khi WebGL không khởi tạo được hoặc ảnh texture lỗi.
- Ảnh nền mang tính trang trí cần bị bỏ qua bởi screen reader. Không để hiệu ứng làm giảm tương phản, cản thao tác CTA hoặc gây tràn ngang.

## Phạm vi kỹ thuật

Agent cần đọc trước `docs/TASK_PORTFOLIO_VISUAL_REDESIGN.md`, `docs/DESIGN.md` và kiểm tra Git status để giữ nguyên mọi thay đổi đang có. Tập trung chỉnh các file phù hợp trong nhóm sau:

- `src/features/portfolio/components/sections/HeroSection.tsx`
- `src/features/portfolio/components/visual/LanyardStage.tsx`
- `src/features/portfolio/components/visual/Lanyard.jsx` và `Lanyard.css`
- `src/features/portfolio/content/site.ts`
- `src/app/globals.css`
- ảnh hero tối ưu trong `public/images/`
- `docs/DESIGN.md` nếu hướng thiết kế thực tế thay đổi

Không xóa hoặc hoàn tác thay đổi chưa được Agent tạo. Không sửa database, migration, route dự án, nội dung project, cấu hình backend hoặc các section khác nếu không thật sự cần cho hero.

## Quy trình thực hiện

1. Đọc task, design notes và các component hiện tại; xác định lớp nào đang tạo khung/panel đỏ và cách Lanyard tính tỷ lệ, kích thước, điểm neo, chiều dài dây.
2. Rà soát tài liệu hình ảnh công khai về dây đeo Van Lang; ghi lại nguồn và chỉ dùng yếu tố đã xác minh.
3. Tạo hoặc chỉnh ảnh nền ngang theo tham khảo A, tăng sắc đỏ/burgundy, giữ vùng sáng trống sau headline; lưu một bản sản xuất tối ưu trong `public/images/`, không lưu nhiều bản xuất trùng lặp.
4. Tái bố trí hero thành một cảnh liền mạch; bỏ panel/viền của stage; nối dây từ dưới header đến thẻ; tăng thẻ và chỉnh đúng dáng dọc.
5. Giữ cấu hình ảnh thẻ thay được qua `site.lanyard`, fallback và hỗ trợ keyboard/reduced-motion.
6. Chạy `pnpm typecheck` và `pnpm build`. Rà soát bằng trình duyệt ở `320`, `375`, `768`, `1024` và `1440` px; kiểm tra không tràn ngang, không che chữ/CTA, dây không bị cắt và thẻ vẫn cân đối.

## Tiêu chí nghiệm thu

- [ ] Hero không còn khung/panel quanh thẻ hoặc mảng nền đỏ đặc phía sau Lanyard.
- [ ] Ảnh tĩnh vật phủ liền vùng hero, có nhiều burgundy/cherry hơn tham khảo A và vẫn giữ vùng đọc chữ rõ.
- [ ] Dây bắt đầu ngay dưới header, kéo dài liên tục đến khoen thẻ, không bị crop hoặc tách khỏi nền chung.
- [ ] Thẻ lớn/dài hơn trạng thái hiện tại, có tỷ lệ dọc gần `54:86`, treo tự nhiên và không che nội dung.
- [ ] Dây lấy cảm hứng từ mẫu Van Lang có nguồn xác minh; không có logo hoặc nội dung nhận diện bịa đặt.
- [ ] Toàn bộ hero tuân thủ palette dự án, giữ nguyên copy và không tạo thông tin cá nhân giả.
- [ ] Mặt thẻ, ảnh chân dung nếu có, mặt sau và dây có thể thay qua cấu hình cục bộ; không phát sinh admin/backend.
- [ ] Dùng được bằng kéo/chạm và bàn phím; focus-visible, reduced-motion và fallback hoạt động.
- [ ] Không tràn ngang, không có crop lỗi ở các breakpoint yêu cầu; `pnpm typecheck` và `pnpm build` thành công.

## Bàn giao

Trong phản hồi cuối, tóm tắt các thay đổi, đường dẫn ảnh mới, nguồn tham khảo Van Lang đã dùng, cách thay ảnh thẻ qua `site.ts`, kết quả typecheck/build và các kích thước responsive đã kiểm tra. Nêu rõ nếu thiếu nguồn hình ảnh hoặc ảnh chân dung thật nên phải dùng phương án không gắn nhận diện/chân dung.
