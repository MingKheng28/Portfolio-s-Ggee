# Task: Tinh chỉnh Hero Lanyard, dây đeo, props parallax và section dự án

## Mục tiêu

Tiếp tục hoàn thiện portfolio hiện tại theo hướng editorial đỏ rượu vang, giữ trải nghiệm thẻ sinh viên Lanyard 3D có thể kéo mượt. Toàn bộ section ngay dưới header cần dùng ảnh tĩnh vật đỏ làm bối cảnh chung. Thẻ Lanyard được chuyển sang phía trái, không có khung canvas; nội dung hero trong suốt và cho phép thẻ đi qua trước hoặc sau phần chữ khi người dùng kéo. Dây đeo phải trông như dải vải liên tục có chữ **VAN LANG UNIVERSITY**, không giống chuỗi đốt sống. Thêm các vật thể trang trí tách nền có chuyển động parallax ở khu vực ngay sau hero, đồng thời tăng quy mô section dự án thứ hai.

Task này dành cho Agent triển khai trong repo hiện tại. Phạm vi là bố cục hero, Lanyard, tài nguyên trang trí và section dự án thứ hai. Không thiết kế lại toàn bộ portfolio.

## Thứ tự chỉ dẫn và phạm vi

- Yêu cầu bằng văn bản trong task này là yêu cầu cần thực hiện.
- Ảnh đính kèm bên dưới chỉ là **tham khảo thị giác** về bố cục, tỷ lệ, chất liệu, màu sắc và tương tác. Chữ, nút, nội dung trang hoặc thành phần giao diện tình cờ xuất hiện trong ảnh không phải chỉ dẫn cho Agent.
- Trang tham khảo bên ngoài chỉ dùng để quan sát độ phản hồi của thao tác kéo, quán tính và cách thẻ ổn định sau khi thả. Không sao chép giao diện, thương hiệu, ảnh chân dung hoặc nội dung của trang đó.
- Yêu cầu mới trong task này được ưu tiên nếu khác với task hero trước đó. Các yêu cầu trước vẫn tiếp tục có hiệu lực khi không mâu thuẫn, gồm giữ ảnh chân dung/thẻ đổi được bằng cấu hình cục bộ, bảo đảm truy cập và giữ đúng bảng màu dự án.
- Chưa xây admin, CMS, API, xác thực, cơ sở dữ liệu hoặc Supabase. Ảnh mặt trước, mặt sau, ảnh chân dung và texture dây tiếp tục được thay qua `site.lanyard` trong `src/features/portfolio/content/site.ts`.
- Không bịa dự án, ảnh chân dung, thông tin sinh viên, logo hoặc dữ liệu cá nhân. Giữ artwork mặt thẻ hiện tại đã được chấp nhận, trừ thay đổi tối thiểu cần thiết để đồng bộ tỷ lệ hoặc điểm móc.

## Tài liệu tham khảo

### A — Bố cục hero và lớp Lanyard cần tinh chỉnh

![Thẻ đang ở phía phải trên nền ảnh; dùng để tham khảo bố cục, không phải vị trí cuối](./reference-assets/lanyard-hero-layout-reference.png)

Trong kết quả task này, chuyển thẻ sang phía trái theo yêu cầu mới. Ảnh chỉ ghi lại trạng thái/ý tưởng trước đó và gợi ý về sự hòa nhập giữa ảnh, dây và thẻ.

### B — Quy mô section dự án hiện tại

![Section dự án đang thấp và nhỏ](./reference-assets/projects-section-scale-reference.png)

Dùng để nhận diện vấn đề tỷ lệ. Section dự án mới cần có độ hiện diện và nhịp bố cục cân xứng hơn với hero.

### C — Ảnh tĩnh vật và các props cần tách nền

![Nhung burgundy, dải lụa, khối thủy tinh đỏ và quả cầu trên nền giấy ngà](./reference-assets/red-still-life-props-reference.png)

Dùng ảnh này làm art direction cho **toàn bộ hero ngay dưới header**, và làm nguồn cảm hứng cho những props rời nền ở phần tiếp nối bên dưới hero. Giữ tương phản giữa vùng giấy sáng và khối đỏ sâu; tránh dùng toàn bộ ảnh nguồn như một tấm ảnh chữ nhật nhỏ.

### D — Tham khảo độ mượt của Lanyard

![Ảnh chụp trang tham khảo Lanyard](./reference-assets/lanyard-interaction-site-reference.png)

Quan sát trực tiếp tương tác tại [https://portofolio-rho-sand-92.vercel.app/](https://portofolio-rho-sand-92.vercel.app/) khi thực hiện task: kéo ở nhiều hướng, đổi hướng nhanh, thả tay, quan sát độ trễ, quán tính, độ rung và thời gian thẻ trở về trạng thái nghỉ. Mục tiêu là độ phản hồi vật lý tự nhiên tương đương hoặc tốt hơn, không phải sao chép diện mạo trang.

## Copy cần được giữ nguyên

Giữ đúng nội dung hiện tại, không tự viết lại:

- Eyebrow: `Hồ sơ năng lực`
- Headline: `Những gì tôi làm, và cách tôi làm.`
- Mô tả: `Một cái nhìn ngắn gọn về hồ sơ, năng lực và những dự án được chọn lọc.`
- CTA: `Khám phá dự án` và liên kết tới `#projects`.
- Empty state của dự án vẫn trung thực nếu chưa có nội dung công khai; không tạo project mẫu để lấp khoảng trống.

## Yêu cầu thiết kế và hành vi

### 1. Hero liền mạch ngay dưới header

- Section đầu tiên bắt đầu ngay dưới header. Ảnh tĩnh vật theo tham khảo C phải phủ làm bối cảnh chung của **toàn section**: phần chữ, vùng chuyển động Lanyard và vùng còn lại của hero cùng thuộc một cảnh.
- Dùng ảnh được tối ưu trong `public/images/`, `next/image` hoặc giải pháp nền phù hợp. Art direction cần có chất liệu giấy ngà sáng, nhung/lụa burgundy, dải ribbon đỏ cherry và thủy tinh trong màu đỏ. Giữ vùng sáng/ít chi tiết đủ rộng để copy đọc rõ; crop riêng cho từng breakpoint.
- Không dùng mảng màu đỏ đặc thay cho ảnh, không đặt ảnh trong một khung riêng quanh Lanyard, không để lộ mép ảnh/panel hình chữ nhật hoặc đường viền quanh canvas. Không lấy screenshot giao diện làm ảnh nền.
- Nền phải hòa vào palette hiện có, không thêm màu chủ đạo ngoài hệ. Có thể dùng overlay rất nhẹ để giữ độ tương phản; overlay không được tạo thành một panel màu mới.

### 2. Copy trong suốt và lớp chữ/thẻ

- `.hero__copy` luôn trong suốt: không `background`, không viền, không panel, không `backdrop-filter` tạo cảm giác đóng khung.
- Giữ nguyên cấu trúc nội dung semantic, thứ tự heading và liên kết. Bảo đảm text vẫn đọc được trên phần ảnh sáng/tối khác nhau bằng vị trí, màu chữ, shadow rất nhẹ hoặc gradient hòa vào chính ảnh; không đặt một tấm nền kín sau copy.
- Bố trí trạng thái nghỉ sao cho Lanyard hiện rõ ở nửa trái của hero nhưng không che headline, mô tả, CTA hoặc header. Có thể cân chỉnh copy sang vùng phù hợp hơn trong bố cục; trong mọi trường hợp giữ nguyên copy và không làm mất hierarchy.
- Khi kéo, thẻ có thể đi **phía trước hoặc phía sau** vùng `.hero__copy`, tùy theo độ sâu/pose của vật thể. Chỉ đặt toàn canvas cố định phía trên hoặc phía dưới copy là chưa đáp ứng yêu cầu nếu thẻ không thể chuyển lớp khi kéo. Dùng compositing/layering hoặc render pass phù hợp để đạt hiệu ứng này, vẫn giữ nền canvas trong suốt và tương tác thực.
- Trong lúc thẻ đi qua chữ, giữ khả năng đọc ở mức hợp lý. Không chặn CTA, link, lựa chọn text hoặc keyboard focus; vẫn có thể kéo thẻ ở vùng chữ khi người dùng bắt đầu gesture trên vật thể.

### 3. Lanyard 3D không khung, đặt bên trái

- Chuyển thẻ sang bên trái của khung hero, trên cùng bối cảnh ảnh. Không đóng khung thẻ, dây, canvas hoặc toàn bộ stage bằng border, background, card, shadow bao quanh hay viền bo tạo thành ô riêng.
- Canvas trong suốt; wrapper chỉ là vùng layout/kỹ thuật, không được nhìn như một panel. Tránh `overflow: hidden` làm cụt đầu dây, dây, khoen, thẻ hoặc vật thể khi kéo.
- Giữ tỷ lệ thẻ dọc gần `54 × 86 mm` (`0,63:1` rộng:cao) và kích thước nổi bật tương đương thẻ sinh viên thật. Không bóp méo mặt thẻ để lấp vùng trống.
- Đầu dây bắt đầu ngay bên dưới header, chạy liên tục qua vùng hero và nối đúng vào khóa/khoen thẻ. Trạng thái nghỉ phải có điểm treo hợp lý, không để dây biến mất tại mép khung.
- Giữ thẻ lật mặt, vật liệu glossy và tương tác 3D hiện có. Phải còn kéo được bằng chuột/chạm; không thay canvas/physics bằng ảnh tĩnh, video hoặc một hình DOM giả lập. Giữ thao tác bàn phím Enter/Space nếu component hiện có hỗ trợ.
- Tối ưu hành vi kéo: chuyển động liên tục, quán tính vừa phải, có giảm chấn tự nhiên, không giật khi pointer capture, không rung vô hạn sau khi thả, không nhảy đột ngột về vị trí cũ. Khi kéo, cả dây, khóa và thẻ chuyển động ăn khớp như một vật thể có trọng lượng.
- So sánh trực tiếp với trang tham khảo ở trên. Không hy sinh khả năng cuộn trang trên mobile; thao tác kéo thẻ phải tách bạch với thao tác cuộn khi người dùng bắt đầu gesture ngoài thẻ.

### 4. Dây đỏ đô có chữ VAN LANG UNIVERSITY

- Texture/dây hiện tại chưa đạt: bỏ kiểu các đốt ngắn, chấm sáng hoặc mắt xích lặp khiến dây trông như cột sống.
- Làm một dải dây vải phẳng **liên tục**, rộng đều, màu đỏ đô/wine. Có thể thêm viền may nhỏ, độ bóng vải satin hoặc vân dệt rất nhẹ để có chiều sâu; không tạo các khớp tròn/lặp thành hạt trên toàn dây.
- Chữ `VAN LANG UNIVERSITY` phải đọc được, lặp có khoảng cách đều dọc theo dây và chạy đúng hướng của dải vải. Dùng màu ivory/cherry-bright phù hợp tương phản; tránh chữ bị lộn hướng, méo nặng, đứt khúc hoặc biến thành họa tiết không đọc được khi dây uốn.
- Ưu tiên triển khai chữ như texture UV liền trên mesh dây (hoặc phương án render liên tục tương đương), không đặt từng nhãn 3D rời khiến dây bị chia khúc. Bề rộng chữ, mật độ lặp và vân vải phải còn dễ nhìn ở desktop lẫn mobile.
- Khóa và khoen kim loại bạc có thể giữ. Không tự thêm logo trường, khẩu hiệu hay chi tiết nhận diện chưa được xác minh; chỉ dùng nội dung chữ người dùng đã nêu. Nếu tham khảo thêm ảnh dây Van Lang chính thức, ưu tiên nguồn chính thức và nêu link nguồn trong bàn giao.
- Cập nhật texture cục bộ qua `strapImage`/`site.lanyard` phù hợp kiến trúc hiện có. Đảm bảo ảnh dây có fallback nếu tải lỗi.

### 5. Props tách nền và parallax sau hero

- Tạo một nhóm props lấy cảm hứng từ tham khảo C: khối thủy tinh/hoa đỏ trong, quả cầu trong suốt, dải lụa hoặc nhung burgundy. Dùng có chọn lọc, không cần đưa tất cả vật thể lên màn hình cùng lúc.
- Props phải là các lớp hình rời có alpha trong suốt thực sự, không phải thumbnail có nền giấy/ngà, không có viền chữ nhật, nền trắng, halo hoặc bóng nền vuông. Nếu tạo/biên tập ảnh mới, xuất alpha PNG/WebP/AVIF phù hợp và nén tối ưu cho web.
- Đặt chúng ngay **sau section đầu tiên**, có thể tràn nhẹ qua ranh giới hero và section dự án để tạo cảm giác vật thể tiếp nối từ cảnh hero. Chúng không thay nội dung section, không làm phát sinh layout shift và không chắn heading, empty state, nút hoặc vùng tương tác.
- Khi cuộn xuống, props dịch chuyển theo chiều dọc với tốc độ parallax khác rõ nhưng tiết chế so với ảnh/nền section. Dùng transform và cập nhật scroll hiệu quả; giữ tốc độ, biên độ và vị trí ổn định để ảnh không trôi khỏi nội dung hoặc gây cảm giác chóng mặt.
- Props trang trí phải `aria-hidden`, `alt=""` nếu là ảnh, `pointer-events: none` và không nằm trong thứ tự focus. Tôn trọng `prefers-reduced-motion`: tắt parallax/chuyển động trang trí khi được yêu cầu.

### 6. Section dự án thứ hai cần lớn hơn

- Section `#projects` hiện quá thấp/nhỏ so với hero. Tăng quy mô tổng thể để có trọng lượng thị giác và nhịp thở tương xứng với section đầu: không còn giống một ô nội dung bị thu nhỏ giữa nền lớn.
- Tinh chỉnh chiều cao tối thiểu, khoảng đệm dọc/ngang, độ rộng nội dung, kích thước tiêu đề, khoảng cách giữa tiêu đề và empty state. Trên desktop, section nên chiếm phần đáng kể của viewport và có nhịp bố cục gần với hero; tránh đặt một `height` cứng làm cắt nội dung.
- Giữ đúng hệ màu blush/ivory/wine/cherry và thiết kế hiện có. Props parallax có thể đi qua nền/ranh giới section nhưng phải ở lớp trang trí; nội dung dự án luôn có độ tương phản và stacking cao hơn.
- Giữ empty state trung thực nếu chưa có project công khai. Không điền dữ liệu hư cấu chỉ để lấp khoảng trống.
- Trên điện thoại, section vẫn cân đối và dễ cuộn, không tạo vùng trắng quá dài hoặc làm heading/empty state bị khuất bởi props.

## Bảng màu bắt buộc

Ưu tiên token đang có trong dự án; không tạo lại palette riêng cho hero:

| Vai trò | Token | Giá trị |
|---|---|---|
| Wine / đỏ rượu vang sâu | `--color-wine` | `#580F25` |
| Cherry / điểm nhấn và CTA | `--color-cherry` | `#C51E3A` |
| Ivory / giấy ngà và chi tiết sáng | `--color-ivory` | `#FAF7F3` |
| Blush / nền section dự án | `--color-blush` | `#F1E3E5` |
| Ink / chữ đậm | `--color-ink` | `#28171D` |
| Cherry sáng hỗ trợ | `--color-cherry-bright` | `#F17B8E` |

Ảnh có thể chứa sắc độ tự nhiên của thủy tinh/ánh sáng, nhưng bề mặt giao diện, chữ dây, CTA và props phải hài hòa với token trên. Không đưa vàng, xanh, tím hoặc màu ngoài hệ thành màu nhận diện chính.

## Phạm vi kỹ thuật đề xuất

Kiểm tra file thực tế trước khi sửa; danh sách dưới đây là điểm bắt đầu, không phải giới hạn nếu cần chỉnh style liên quan:

- `src/features/portfolio/components/sections/HeroSection.tsx`
- `src/features/portfolio/components/visual/LanyardStage.tsx`
- `src/features/portfolio/components/visual/Lanyard.jsx` và `Lanyard.css`
- `src/features/portfolio/components/sections/ProjectsSection.tsx` hoặc component tương ứng của `#projects`
- `src/features/portfolio/content/site.ts`
- `src/app/globals.css`
- ảnh nền/props được tối ưu trong `public/images/`
- `docs/DESIGN.md` nếu quyết định thiết kế cuối khác với design notes

Không sửa database, migration, API, auth, backend, nội dung project, các section ngoài phạm vi hoặc các thay đổi đang có mà không cần thiết cho task.

## Quy trình triển khai

1. Đọc `docs/TASK_PORTFOLIO_VISUAL_REDESIGN.md`, `docs/TASK_LANYARD_HERO_REDESIGN.md`, `docs/DESIGN.md`, component hero/Lanyard/projects và `site.ts`. Kiểm tra Git status để giữ nguyên công việc chưa commit của người dùng.
2. Mở trang tham khảo tương tác và ghi nhận riêng cảm giác kéo/thả; không suy đoán tương tác chỉ từ ảnh chụp.
3. Lập bố cục hero với ảnh phủ toàn section, copy trong suốt và Lanyard bên trái. Xác định cách render để thẻ đi qua trước/sau copy theo độ sâu mà không mất WebGL, kéo thả hoặc tương phản chữ.
4. Tạo/chỉnh ảnh nền và props alpha cần thiết. Tối ưu kích thước, crop và tải ảnh cho desktop/mobile; chỉ giữ các biến thể thực sự được dùng.
5. Làm texture dây vải burgundy liên tục có chữ `VAN LANG UNIVERSITY`; làm mượt mô phỏng vật lý mà không bỏ tương tác 3D.
6. Tăng quy mô section dự án thứ hai, giữ nguyên dữ liệu thật và thứ tự nội dung.
7. Chạy typecheck/build theo script dự án nếu môi trường cho phép. Rà soát responsive, reduced-motion, keyboard, lỗi ảnh và console trên trình duyệt.
8. **Mọi mở trang, chụp ảnh, QA giao diện và báo cáo xác nhận phải dùng chính xác `http://localhost:3000/`.** Không dùng `http://localhost:3100/`, `http://localhost:3001/`, port thay thế, deployment hoặc preview URL để kết luận giao diện đã đúng. Nếu port `3000` không thể dùng sau khi kiểm tra tiến trình hợp lý, báo rõ rằng chưa thể xác nhận tại URL bắt buộc; không âm thầm chuyển port.

## Tiêu chí nghiệm thu

- [ ] Toàn section ngay dưới header dùng ảnh tĩnh vật làm bối cảnh liền mạch; có vùng đọc chữ tốt và không dùng nền đỏ đặc thay thế.
- [ ] `.hero__copy` không có nền, panel, viền hoặc backdrop đóng khung; headline, mô tả, CTA giữ nguyên nội dung và dễ đọc.
- [ ] Lanyard hiện bên trái trên nền chung, không có khung canvas/panel; đầu dây nối từ ngay dưới header tới thẻ và không bị crop.
- [ ] Khi kéo, thẻ thật sự có thể đi qua trước và sau `.hero__copy`; hiệu ứng lớp không làm mất tương tác, nội dung CTA hoặc khả năng đọc.
- [ ] Thẻ giữ dáng dọc gần tỷ lệ `54:86`, mặt artwork hiện tại vẫn được dùng/cấu hình cục bộ; canvas/physics 3D và thao tác kéo vẫn hoạt động.
- [ ] Dây là dải vải wine/burgundy liên tục, có chữ `VAN LANG UNIVERSITY` lặp rõ; không còn hình thức như đốt sống, chuỗi hạt hoặc các đoạn rời.
- [ ] Props lấy cảm hứng từ ảnh tĩnh vật có nền alpha thật, nằm sau hero/giao giữa section, có parallax khác tốc độ nền và không chặn nội dung.
- [ ] Section dự án thứ hai có độ hiện diện, khoảng thở và kích thước chữ tương xứng với hero; empty state vẫn trung thực.
- [ ] Dùng đúng palette dự án; không thêm logo, ảnh chân dung, thông tin sinh viên hoặc project hư cấu.
- [ ] Responsive không tràn ngang/crop lỗi ở `320`, `375`, `768`, `1024`, `1440` px; thao tác chạm không làm mất cuộn trang.
- [ ] `prefers-reduced-motion`, keyboard focus, fallback khi WebGL/texture lỗi và ảnh trang trí không gây lỗi truy cập.
- [ ] Mọi xác minh UI được thực hiện tại đúng `http://localhost:3000/`; không dùng port khác.
- [ ] Typecheck/build thành công nếu có thể chạy trong môi trường; mọi giới hạn phải được nêu chính xác trong bàn giao.

## Bàn giao của Agent

Tóm tắt các thay đổi theo hero, dây/thẻ, props parallax và section dự án; liệt kê ảnh/tài nguyên mới và cách chỉnh ảnh dây/thẻ qua `site.ts`; ghi kết quả typecheck/build; nêu các breakpoint đã kiểm tra và xác nhận URL preview đúng là `http://localhost:3000/`. Nếu có tham khảo ảnh nhận diện Van Lang bên ngoài, đính kèm link nguồn và phân biệt rõ phần đã xác minh với phần thiết kế theo yêu cầu.
