# Portfolio — Roadmap hoàn thiện theo yêu cầu mới

**Trạng thái:** Kế hoạch đề xuất, chưa phải thay đổi giao diện đã triển khai  
**Căn cứ:** `PORTFOLIO_STORY_WORKBOOK_FINAL.md`, 11 ảnh tham chiếu tại `docs/BA_Requirement/`, rà soát code hiện tại và UI Vision trên `http://localhost:3000/` ở viewport 1280×720.

## 1. Tóm tắt định hướng

Không cần đập đi làm lại. Portfolio hiện có lanyard hero, props bay, chất liệu hình ảnh, gallery dự án và cấu trúc section tốt để phát triển tiếp. Hướng mới là làm nó **thật sự mang cá tính một họa sĩ 2D**: nhiều màu, vui, có nét vẽ/sticker/ngôi sao và cảm giác sketchbook/studio; đồng thời giữ điều hướng, khả năng đọc, truy cập dự án và liên hệ thật rõ.

Các props/ảnh chưa tách nền **không mặc định là lỗi cần xóa phông**. Nếu có nguồn gốc và quyền sử dụng rõ, hãy coi chúng như vật thể/still-life có chủ ý trong studio — bố cục, viền, bóng, nền và nhãn nhất quán — không cố biến mọi asset thành cutout. Ảnh moodboard chỉ là tham chiếu thẩm mỹ, không tự động được phép đăng làm nội dung portfolio.

**Nguyên tắc xuyên suốt:** Màu mè có kiểm soát; tương tác là điểm cộng chứ không phải điều kiện để xem tác phẩm; nội dung và tác phẩm thật quan trọng hơn hiệu ứng.

## 2. Phân tích yêu cầu và đánh giá hiện trạng

### Điều khách hàng đang muốn truyền tải

Workbook mô tả Gigi là họa sĩ 2D, muốn tiếp cận cộng đồng sáng tạo và cơ hội freelance/commission; giọng văn mong muốn vui, dễ thương, có hài hước. Các điểm có thể phát triển thành câu chuyện gồm khả năng làm đa dạng, sketch-first, tạo hình/shape, dự án boardgame, animatic, học tại Văn Lang từ 2023, RMIT Game Jam 2025, mục tiêu học bổng và motif ngôi sao. Đây là dữ liệu đầu vào, chưa phải tất cả đều là thông tin công khai đã được xác minh.

### Những gì UI Vision quan sát được

Tại 1280×720, trang hiện tại có hero nền rose/cherry có texture, lanyard card lớn, props nghệ thuật quanh rìa, chữ kiểu editorial và navigation dạng capsule. Phần dưới có About, projects, materials và contact; projects có nhóm Studio/Arts/Boardgame và gallery tương tác. Hướng này đã có cá tính, nhưng đang nghiêng nhiều về burgundy/cherry hơn các tham chiếu pastel/candy, sticker vẽ tay và bố cục sketchbook nhiều lớp.

UI Vision cũng thấy nội dung generic như “Hồ sơ năng lực”, “Portfolio cá nhân” và lời giới thiệu chung; chưa truyền tải rõ Gigi/2D artist. Có horizontal scrollbar ở mép dưới ảnh chụp desktop — cần xác định nguyên nhân và xử lý trước khi nghiệm thu. Đây là kết quả quan sát, chưa khẳng định nguyên nhân cụ thể.

### Khoảng cách/điểm cần giữ

- **Giữ và phát triển:** hero lanyard, ngôn ngữ cherry/wine làm màu neo, props, project gallery, các section hiện có, hỗ trợ keyboard/reduced-motion.
- **Thay đổi có chủ đích:** mở rộng palette bằng màu kẹo/pastel đã chọn; thêm nét doodle/sticker/ngôi sao; sắp props thành bố cục studio có chủ ý; chuyển hero và copy sang identity của Gigi; làm tác phẩm dễ khám phá hơn carousel.
- **Chưa thể tự kết luận:** nội dung cá nhân chính xác, dự án nào được phép công khai, vai trò/credit, ảnh nào do Gigi sở hữu, contact/social nào sẽ dùng, tiếng Anh có nằm trong scope ra mắt hay không.

## 3. Roadmap theo giai đoạn

### Giai đoạn 0 — Chốt nội dung, quyền sử dụng và mục tiêu

**Mục tiêu:** Không thiết kế trên giả định sai và tránh công bố thông tin/ảnh chưa được duyệt.

**Việc cần làm**
1. Xác nhận tên hiển thị, chức danh (ví dụ “2D Artist”), một câu định vị, giọng văn, ngôn ngữ, email/social và CTA chính.
2. Chọn 4–8 tác phẩm đại diện; xác nhận tên dự án, năm, brief/bối cảnh, vai trò cá nhân, cộng tác viên, quy trình, kết quả và quyền đăng.
3. Xác minh thông tin boardgame và animatic; đưa lên site khi có artwork, credit và mô tả đúng vai trò.
4. Đánh dấu 11 ảnh tham chiếu là moodboard hay asset được phép dùng. Kiểm kê props đang có: chủ sở hữu, nguồn, mục đích (trang trí hay bằng chứng năng lực), alt text.
5. Xác nhận cách thể hiện các mốc học tập/sự kiện; không biến mục tiêu học bổng thành thành tích đã đạt. Kiểm tra hàm ý nhận diện trên dây đeo/card trước khi xuất bản.

**Đầu ra:** content inventory và asset/credit inventory được chủ portfolio duyệt.

**Điều kiện qua giai đoạn:** mọi claim, credit, hình ảnh và liên hệ được định danh là đã xác minh/được phép; các mục còn thiếu được ẩn hoặc ghi rõ chưa sẵn sàng, không tự bịa.

### Giai đoạn 1 — Art direction và bố cục responsive

**Mục tiêu:** Rực rỡ và độc đáo nhưng có hệ thống, tránh biến trang thành một moodboard khó đọc.

**Việc cần làm**
1. Giữ màu nền tảng hiện có (ivory/cherry/wine/blush), chọn thêm một palette nhỏ màu pastel/candy làm accent; dùng màu theo vai trò (nền, chữ, nhấn, sticker) thay vì ngẫu nhiên.
2. Định nghĩa quy tắc về ngôi sao, doodle, sticker, plaid/pattern, texture, viền, shadow, caption và crop tác phẩm. Ưu tiên artwork gốc hoặc asset có quyền sử dụng.
3. Tạo bố cục props kiểu “trên bàn làm việc/đồ nghề của họa sĩ”: props nền liền có thể giữ nguyên, nhưng đặt vào khung, mảng màu, shadow hoặc composition có chủ ý; không cần xóa phông đồng loạt.
4. Cân bằng vùng nhiều màu với vùng nghỉ thị giác để headline, CTA và tác phẩm không bị lấn át.
5. Sửa horizontal overflow sau khi xác định nguồn; kiểm tra breakpoint mobile/tablet/desktop.

**Touchpoint dự kiến:** `src/app/globals.css`, `docs/DESIGN.md`, `HeroArtProps.tsx`, asset trong `public/images/`.

**Điều kiện nghiệm thu:** không có cuộn ngang ngoài ý muốn ở các viewport mục tiêu; props không che chữ/nút; tương phản đạt mức đọc được; layout không phụ thuộc vào asset đã bị xóa nền.

### Giai đoạn 2 — Identity-led hero và đường dẫn rõ ràng

**Mục tiêu:** Trong vài giây, người xem biết đây là ai, làm gì, nên xem gì và liên hệ ra sao.

**Việc cần làm**
1. Thay copy generic/placeholder bằng nội dung đã duyệt về Gigi và thực hành 2D art; giữ giọng playful/cute/hài hước vừa đủ.
2. Giữ lanyard như điểm nhận diện nhưng đảm bảo card và nghề nghiệp đọc được cả khi không tương tác.
3. Đặt CTA xem tác phẩm và liên hệ trực tiếp, không bắt người xem xoay/thả lanyard hay khám phá hiệu ứng mới tìm thấy.
4. Dùng ngôi sao và sticker làm motif xuyên suốt, có phân cấp và không cạnh tranh với tên/tác phẩm.
5. Giữ điều khiển chuột/touch/keyboard phù hợp và fallback tĩnh; chuyển động không mang thông tin duy nhất.

**Touchpoint dự kiến:** `HeroSection.tsx`, `LanyardStage.tsx`, `Lanyard.jsx`, `copy.ts`, `site.ts`, card assets trong `public/images/`.

**Điều kiện nghiệm thu:** tên/role/CTA đọc được ở desktop và mobile; hoạt động khi tắt motion; keyboard focus nhìn thấy được; không có placeholder mặc định trong bản publish.

### Giai đoạn 3 — Portfolio tác phẩm là trọng tâm

**Mục tiêu:** Cho phép người xem xem nhanh nhiều tác phẩm; interaction 3D là tùy chọn, không phải nút thắt.

**Việc cần làm**
1. Chốt taxonomy theo chủ đề dựa trên tác phẩm thật; không mặc định Studio/Arts/Boardgame là cấu trúc cuối cùng.
2. Cho xem một nhóm tác phẩm đại diện ngay dưới phần mở đầu bằng grid/list rõ ràng; mỗi tác phẩm có đường mở trực tiếp.
3. Giữ carousel/3D như cách khám phá phụ, nhưng tránh giấu phần lớn tác phẩm sau thao tác và đảm bảo touch/keyboard.
4. Xây case study theo mức độ sẵn sàng: bối cảnh/brief, vai trò, sketch/process, lựa chọn tạo hình, kết quả, credit và liên kết bằng chứng.
5. Xử lý empty state hữu ích nếu chưa có dự án publish; không render card giả để lấp chỗ trống.

**Touchpoint dự kiến:** `ProjectsSection.tsx`, `ProjectsGallery.tsx`, `ProjectCard.tsx`, `ProjectsIndex.tsx`, `ProjectDetailView.tsx`, `project-artworks.ts`, `public-projects.ts`, `public/images/projects/`.

**Điều kiện nghiệm thu:** tác phẩm có thể được khám phá không cần dùng carousel; nhóm dự án có ý nghĩa; mỗi dự án có thông tin role/credit chính xác; empty state rõ ràng; không có broken image.

### Giai đoạn 4 — Story, quy trình và contact

**Mục tiêu:** Kể một câu chuyện ngắn có thật và nối câu chuyện với tác phẩm/cơ hội freelance.

**Việc cần làm**
1. Viết đoạn giới thiệu ngắn dựa trên câu trả lời được Gigi duyệt; xác minh chuyện cup-holder/event lớp 9 trước khi dùng.
2. Thể hiện sketch-first, form/shape và khả năng đa dạng bằng ví dụ trong tác phẩm thay vì chỉ tuyên bố.
3. Thêm process, học tập, Game Jam và mốc khác khi có mô tả/credit/ngày tháng chính xác.
4. Đặt contact/commission CTA rõ, hoạt động trên mobile và không chỉ xuất hiện khi hover.

**Touchpoint dự kiến:** `AboutSection.tsx`, `ProcessSection.tsx`, `ExperienceSection.tsx`, `ContactSection.tsx`, portfolio data/copy và cấu hình home.

**Điều kiện nghiệm thu:** không có tiểu sử hoặc kết quả suy diễn; contact hoạt động; nội dung có thể quét nhanh và liên kết được với tác phẩm.

### Giai đoạn 5 — Kiểm thử UI, accessibility và phát hành

**Kiểm tra bắt buộc**
- UI Vision tại mobile, tablet và desktop; xác nhận không còn horizontal overflow, crop xấu hay CTA bị che.
- Header/anchor, theme switcher/gallery, mở project và contact link hoạt động trực tiếp.
- Keyboard-only: tab order, focus visible, carousel/controls có nhãn và thao tác được.
- `prefers-reduced-motion`: lanyard/parallax/carousel có phương án tĩnh; nội dung vẫn đầy đủ.
- Ảnh: tải được, alt phù hợp; ảnh trang trí được ẩn khỏi screen reader; đo kích thước và thời gian tải ở mobile.
- Kiểm tra empty/loading/error/missing content; không có placeholder hoặc ảnh tham chiếu chưa được phép.
- Kiểm tra đọc được trên nền nhiều màu và xác minh mọi link bên ngoài.

**Điều kiện nghiệm thu release:** không có blocker về nội dung, quyền ảnh, accessibility cơ bản, lỗi layout hay broken links; tác phẩm và thông tin liên hệ tìm thấy rõ ràng.

## 4. Ưu tiên và phụ thuộc

| Ưu tiên | Nội dung | Phụ thuộc | Phân loại |
|---|---|---|---|
| P0 | Xác nhận identity, audience, copy, tác phẩm, credit, quyền ảnh | Gigi/chủ portfolio duyệt | Blocker nội dung |
| P0 | Bỏ placeholder; xử lý horizontal overflow | P0 + kiểm tra viewport | Blocker phát hành |
| P1 | Palette/sticker/props art direction | Asset inventory | Visual direction |
| P1 | Hero identity + CTA trực tiếp | Copy được duyệt | Core UX |
| P1 | Work-first grid/list, theme và empty state | Tác phẩm publishable | Core UX |
| P2 | Case study boardgame/animatic/process | Tư liệu và credit đủ | Nội dung nâng cao |
| P2 | Motion/performance polish và analytics | Core experience ổn định | Sau nền tảng |

Không coi CMS/schema mới là mặc định: trước hết xác nhận hệ thống quản trị/nội dung hiện tại có chứa được theme, credit, process media và dữ liệu cần thiết không.

## 5. Rủi ro và cách giảm thiểu

- **Maximalism làm giảm khả năng đọc:** giới hạn màu theo vai trò, tạo khoảng nghỉ thị giác, kiểm tra contrast và CTA.
- **Ảnh tham chiếu không có quyền sử dụng:** dùng làm moodboard; tạo lại bằng artwork gốc hoặc chỉ phát hành asset đã được cấp phép.
- **Props chưa xóa nền bị hiểu là asset lỗi:** xử lý như một composition cố ý, nhưng chỉ khi nguồn gốc/độ phân giải phù hợp; không dùng props trang trí thay cho bằng chứng năng lực.
- **Carousel/3D che nội dung:** luôn có grid/list, direct links, keyboard/touch và reduced-motion.
- **Copy và thành tích chưa xác thực:** giữ ở trạng thái draft/ẩn cho đến khi Gigi xác nhận; không biến aspiration thành thành tích.
- **Hiệu ứng và ảnh nặng trên mobile:** đo tải thật, giới hạn parallax/3D và có fallback.

## 6. Kết luận / quyết định tiếp theo

Bước tiếp theo nên là **hoàn tất Giai đoạn 0 và xử lý hai việc UX rõ ràng trước**: thay nội dung generic bằng identity đã duyệt, và sửa horizontal overflow; sau đó làm art-direction pass để mở rộng màu và sắp props có chủ ý. Không cần bỏ lanyard hay xóa phông toàn bộ props. Việc đưa thêm boardgame/animatic lên site chỉ nên bắt đầu khi đã xác nhận media, vai trò và quyền công bố.

## 7. Tham chiếu mã nguồn và tư liệu

- Yêu cầu: `docs/BA_Requirement/PORTFOLIO_STORY_WORKBOOK_FINAL.md`
- Visual direction hiện tại: `docs/DESIGN.md`
- Hero: `src/features/portfolio/components/sections/HeroSection.tsx`
- Props: `src/features/portfolio/components/visual/HeroArtProps.tsx`
- Lanyard: `src/features/portfolio/components/visual/LanyardStage.tsx`, `src/features/portfolio/components/visual/Lanyard.jsx`
- Copy/config: `src/features/portfolio/content/copy.ts`, `src/features/portfolio/content/site.ts`
- Dự án: `src/features/projects/components/ProjectsSection.tsx`, `ProjectsGallery.tsx`, `ProjectCard.tsx`, `ProjectDetailView.tsx`; `src/features/projects/data/`
- Ảnh props đang có: `public/images/props/`
- Ảnh UI Vision desktop: `gui-test-screenshots/t1_home_hero_lanyard.png`
