# Kế hoạch dự án Portfolio cá nhân

**Mục tiêu:** xây dựng portfolio song ngữ, dễ xem trên điện thoại và máy tính, làm rõ năng lực qua dự án thực tế và giúp HR hoặc khách hàng liên hệ nhanh.

**Phạm vi đề xuất:** MVP trong **10 ngày làm việc**, khoảng **40–50 giờ** của một người. Các lựa chọn về mục tiêu, dự án và thời hạn dưới đây là giả định hợp lý từ thông tin đã cung cấp; có thể điều chỉnh khi bắt đầu làm.

## Giai đoạn 1 — Phỏng vấn lấy yêu cầu BA–PO

| Câu hỏi của BA | Trả lời của PO |
|---|---|
| **1. Mục tiêu và đối tượng xem chính?** | Ưu tiên dùng portfolio để ứng tuyển vị trí liên quan đến Web/App, AI hoặc Data; mục tiêu phụ là tạo đầu mối nhận dự án freelance. Người xem chính là HR, quản lý kỹ thuật, founder và khách hàng tiềm năng. Portfolio cần giúp họ nhanh chóng hiểu tôi làm được gì, xem bằng chứng và tải CV hoặc liên hệ. |
| **2. Làm nổi bật nhiều mảng kỹ năng mà không gây rối như thế nào?** | Dùng một thông điệp xuyên suốt, chẳng hạn: **“Tôi xây dựng sản phẩm số từ trải nghiệm web/app đến dữ liệu và AI.”** Trình bày kỹ năng theo ba nhóm: **Build** (Web/App), **Intelligence** (AI/Data), **Growth** (Marketing/đo lường). Mỗi nhóm phải được chứng minh bằng dự án và vai trò cụ thể, thay vì chỉ liệt kê công nghệ. |
| **3. Case study cần có cấu trúc nào?** | Mỗi dự án kể theo trình tự: bài toán và bối cảnh → vai trò và ràng buộc → giải pháp cùng lý do chọn → cách triển khai/công nghệ → kết quả có bằng chứng → bài học hoặc bước tiếp theo. Ưu tiên 3 dự án tiêu biểu: một sản phẩm Web/App, một ứng dụng AI, và một dự án Data Analytics hoặc Marketing Measurement. Chỉ nêu số liệu có thật; nếu chưa có kết quả kinh doanh, dùng chỉ số kỹ thuật hoặc kết quả thử nghiệm và ghi rõ phạm vi đo. |
| **4. Có cần chatbot AI, tracking hay blog không?** | Có analytics cơ bản để biết trang nào được xem và người xem đến từ đâu. **Không đưa chatbot vào MVP**: chatbot cần nguồn dữ liệu tốt, có thể trả lời sai và làm tăng công việc vận hành. Năng lực AI nên được thể hiện bằng case study. Blog để Phase 2, sau khi có lịch viết ổn định. |
| **5. Yêu cầu phi chức năng?** | Giao diện responsive, nội dung tiếng Việt và tiếng Anh, SEO cơ bản, tải nhanh và ít JavaScript phía trình duyệt. Mục tiêu Core Web Vitals ở phân vị 75 là LCP ≤ 2,5 giây, INP ≤ 200 ms và CLS ≤ 0,1; dữ liệu thực địa chỉ có ý nghĩa khi đã có đủ lượt truy cập. [Google Web Vitals](https://web.dev/articles/vitals) |
| **6. Ràng buộc thời gian và ngân sách?** | Hoàn thành trong 2 tuần làm việc. Không dùng backend, CMS trả phí hoặc API AI trong MVP. Hosting có thể miễn phí; tên miền riêng là khoản phí tùy chọn nếu muốn địa chỉ chuyên nghiệp hơn. |

**Chỉ số cần theo dõi sau khi ra mắt:** lượt xem trang dự án, lượt tải CV, lượt nhấp liên hệ và số liên hệ phù hợp nhận được. Trong tháng đầu, mục tiêu chính là lấy đường cơ sở; chưa nên đặt chỉ tiêu chuyển đổi khi chưa có dữ liệu lưu lượng.

## Giai đoạn 2 — Đặc tả yêu cầu

### Sitemap đề xuất

```text
/                     Trang chủ tiếng Việt
/en/                  Trang chủ tiếng Anh
/projects/            Danh sách dự án
/projects/[slug]/     Chi tiết case study
/en/projects/[slug]/  Chi tiết dự án tiếng Anh
CV tiếng Việt / CV tiếng Anh
```

Trang chủ gồm: giới thiệu ngắn, dự án tiêu biểu, nhóm năng lực, phần giới thiệu bản thân và liên hệ. Blog không nằm trong MVP. Chọn ngôn ngữ nên giữ người xem ở trang tương ứng; dùng URL riêng cho từng ngôn ngữ để dễ chia sẻ và lập chỉ mục.

### Luồng người dùng

1. Người xem vào từ CV, LinkedIn, GitHub hoặc tìm kiếm.
2. Đọc thông điệp chính và nhận diện vai trò phù hợp.
3. Chọn một dự án tiêu biểu để xem bài toán, vai trò, cách làm và kết quả.
4. Tải CV, mở GitHub/demo, hoặc liên hệ qua email và LinkedIn.

### MoSCoW

| Mức độ | Tính năng |
|---|---|
| **Must-have** | Thông điệp định vị rõ; trang chủ VI/EN; 3 case study thực chất; CV tải được; CTA email/LinkedIn; responsive; tiêu đề và mô tả SEO; sitemap/robots; HTTPS; kiểm tra liên kết và nội dung trước khi ra mắt. |
| **Should-have** | Bộ lọc dự án theo Web/App, AI, Data; ảnh xem trước dự án; schema phù hợp cho hồ sơ cá nhân; Google Search Console; theo dõi lượt xem và hiệu năng; khả năng truy cập bằng bàn phím. |
| **Could-have — Phase 2** | Blog, chatbot hỏi đáp dựa trên nội dung portfolio, form nhận yêu cầu, newsletter, chế độ tối, đo sự kiện CTA chi tiết. |
| **Won’t-have trong MVP** | Đăng nhập người dùng, cơ sở dữ liệu, CMS riêng, chatbot tạo câu trả lời tự do, hoạt ảnh phức tạp, session replay và các chỉ số thành tích chưa có bằng chứng. |

Cloudflare Web Analytics phù hợp để theo dõi lượt xem và hiệu năng theo hướng giảm thu thập dữ liệu cá nhân. Hiện công cụ chưa hỗ trợ custom events hoặc UTM; nếu cần đo riêng lượt nhấp CTA, hãy bổ sung một công cụ sự kiện ở Phase 2. [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/about/), [Cloudflare Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/)

## Giai đoạn 3 — Giải pháp kỹ thuật

| Lớp | Đề xuất | Lý do |
|---|---|---|
| **Frontend** | Astro, TypeScript, CSS; Tailwind CSS nếu đã quen | Portfolio phần lớn là nội dung tĩnh, nên có thể ưu tiên HTML tạo sẵn và chỉ thêm JavaScript cho tương tác cần thiết. |
| **UI và chuyển động** | Thành phần Astro và CSS; chuyển động nhỏ, có hỗ trợ `prefers-reduced-motion` | Không cần thêm thư viện UI hoặc animation lớn cho MVP. |
| **Nội dung** | Markdown/MDX và Astro Content Collections; chưa cần CMS | Nội dung được lưu cùng mã nguồn, dễ viết case study và không phải duy trì dịch vụ riêng. Astro hỗ trợ nội dung Markdown/MDX cùng schema để kiểm tra cấu trúc dữ liệu. [Astro Content Collections](https://docs.astro.build/en/guides/content-collections/) |
| **Ảnh** | Ảnh đã nén, kích thước phù hợp; dùng Astro `<Image />` cho ảnh nội bộ | Astro hỗ trợ tạo ảnh responsive và tối ưu ảnh khi build. [Astro Images](https://docs.astro.build/en/guides/images/) |
| **Analytics và SEO** | Cloudflare Web Analytics cho lượt xem/hiệu năng; Google Search Console cho hiệu suất tìm kiếm | Giữ analytics gọn; Search Console giúp theo dõi website hiển thị trong Google Search. [Google Search Console](https://developers.google.com/search/docs/monitor-debug/search-console-start) |
| **Hosting/CI/CD** | Cloudflare Pages Free, kết nối GitHub để tự build và deploy | Gói Free hiện giới hạn 500 build/tháng và 20.000 tệp mỗi website, đủ rộng cho portfolio nhỏ. Có thể dùng tên miền `pages.dev`; tên miền riêng cần trả phí cho nhà đăng ký. [Cloudflare Pages Limits](https://developers.cloudflare.com/pages/platform/limits/), [Custom Domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) |

**Lưu ý khi chọn Vercel:** gói Hobby hiện chỉ dành cho mục đích cá nhân hoặc phi thương mại; Vercel định nghĩa sử dụng thương mại bao gồm website phục vụ lợi ích tài chính. Portfolio nhằm nhận freelance có thể không phù hợp với điều kiện đó. [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby), [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)

**AI trong MVP:** trình bày một dự án AI có phạm vi, dữ liệu và kết quả rõ ràng. Nếu sau này thêm chatbot, giới hạn câu hỏi vào nội dung portfolio, trả đường dẫn nguồn và có nút liên hệ dự phòng; tính chi phí API và giới hạn sử dụng trước khi triển khai.

## Giai đoạn 4 — Kế hoạch thực hiện

| Giai đoạn | Công việc cụ thể | Đầu ra | Thời gian ước tính | Tiêu chí hoàn thành (DoD) |
|---|---|---|---:|---|
| **1. Chốt mục tiêu** | Chọn nhóm vị trí/khách hàng ưu tiên; viết thông điệp định vị; thống nhất KPI và phạm vi MVP | Brief một trang, tiêu chí ưu tiên dự án | 0,5 ngày | Có một câu định vị, hai CTA chính và danh sách tính năng MVP |
| **2. Chọn và thu thập bằng chứng** | Chọn 3 dự án; gom ảnh, demo, repo, vai trò, ràng buộc, số liệu; xử lý thông tin nhạy cảm | Hồ sơ bằng chứng cho từng dự án | 1 ngày | Mỗi dự án có vai trò rõ, bằng chứng truy cập được và số liệu được xác minh hoặc ghi rõ là chưa có |
| **3. Viết nội dung song ngữ** | Viết case study tiếng Việt; biên tập bản tiếng Anh; chuẩn bị CV và nội dung trang chủ | Bản nội dung VI/EN | 1,5 ngày | Nội dung đủ cho mọi trang MVP; bản dịch giữ đúng ý và không phóng đại kết quả |
| **4. Sitemap và wireframe** | Phác thảo trang chủ, trang danh sách và mẫu case study; bố trí CTA trên mobile | Wireframe mobile/desktop | 1 ngày | Người xem tìm thấy dự án, CV và liên hệ trong luồng rõ ràng |
| **5. Dựng nền tảng** | Tạo Astro project, layout, màu sắc/chữ/spacing, cấu hình nội dung và locale | Khung website và cấu trúc nội dung | 1,5 ngày | Các trang VI/EN có route riêng; nội dung dự án có schema thống nhất |
| **6. Xây trang và đưa nội dung vào** | Dựng trang chủ, danh sách dự án, mẫu chi tiết; thêm ảnh, CV, liên kết và CTA | Bản MVP đầy đủ nội dung | 2 ngày | Ba case study xem được trên desktop/mobile; mọi CTA và liên kết dẫn đúng nơi |
| **7. SEO và analytics** | Thêm metadata, canonical/hreflang, Open Graph, sitemap, robots; kết nối Search Console và analytics | Bản preview sẵn sàng ra mắt | 1 ngày | Mỗi trang có metadata riêng; sitemap được tạo; analytics hoạt động theo cấu hình |
| **8. Rà soát và ra mắt** | Kiểm tra thủ công nội dung, ngôn ngữ, responsive, bàn phím, hình ảnh, liên kết và hiệu năng; deploy production | Website hoạt động công khai, checklist bàn giao | 1,5 ngày | Không có lỗi hiển thị nghiêm trọng; CV và CTA dùng được; các chỉ số Core Web Vitals được rà soát theo mục tiêu đề ra |

Đối với Core Web Vitals, dùng kiểm tra phòng thí nghiệm trước khi ra mắt để phát hiện vấn đề rõ rệt; kiểm tra thực địa sau khi website có đủ lượt truy cập. Mục tiêu khuyến nghị của Google được xét ở phân vị 75. [Web Vitals](https://web.dev/articles/vitals)

### Rủi ro và cách xử lý

| Rủi ro | Cách khắc phục |
|---|---|
| Nhiều mảng kỹ năng làm thông điệp mất trọng tâm | Chỉ giữ ba nhóm năng lực và chọn tối đa ba dự án làm bằng chứng chính. |
| Không có chỉ số kết quả rõ ràng | Đo các chỉ số có thể xác minh như thời gian xử lý, độ chính xác thử nghiệm, độ trễ, số bước được tự động hóa; ghi rõ đây là thử nghiệm nếu chưa triển khai thực tế. |
| Dự án có NDA hoặc thông tin khách hàng | Ẩn tên và dữ liệu nhận diện; chỉ công bố hình ảnh/số liệu được phép chia sẻ. |
| Sa đà vào hiệu ứng và chỉnh giao diện | Chốt thiết kế sau wireframe; giới hạn chuyển động ở các tương tác nhỏ; dành thời gian cố định cho nội dung và ra mắt. |
| Song ngữ làm khối lượng nội dung tăng | Viết bản tiếng Việt trước, dùng cùng cấu trúc nội dung cho tiếng Anh, tránh thêm trang không cần thiết. |
| Chatbot hoặc blog kéo dài tiến độ | Đưa vào backlog Phase 2; hoàn thành 3 case study và luồng liên hệ trước. |
| Không có dữ liệu để biết portfolio có hiệu quả không | Theo dõi lượt xem trang và hiệu năng trước; bổ sung đo CTA khi thực sự cần sự kiện chuyển đổi chi tiết. |
| Dự án bị trì hoãn vì sửa nội dung liên tục | Chốt bản nội dung cho MVP trước khi dựng trang; giới hạn các vòng sửa và ra mắt bản đầu trong 10 ngày. |
