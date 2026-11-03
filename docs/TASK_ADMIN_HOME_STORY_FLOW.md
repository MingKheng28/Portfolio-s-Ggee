# Task: Hợp nhất Admin và quản lý dòng kể chuyện của Home

## Mục tiêu

Sửa trải nghiệm quản trị để một sidebar điều hướng thống nhất hoạt động trên toàn bộ khu vực Admin; làm mới bố cục dashboard và các màn quản trị theo các pattern phù hợp từ Dashlite 3.4.0; tổ chức nội dung theo các phần thực sự xuất hiện trên Home; cho phép quản trị menu header và thứ tự/hiển thị các section; giữ nguyên trải nghiệm portfolio cuộn theo câu chuyện từ đầu trang đến cuối trang.

Task này dành cho Agent triển khai trong repo hiện tại. Kết quả cần dùng dữ liệu và API thật, giữ đúng kiến trúc Next.js/PostgreSQL đang có, có thể bảo trì và kiểm tra được. Không dừng ở việc đổi CSS để sidebar nhìn giống nhau.

## Thứ tự yêu cầu và cách đọc tài liệu

1. Yêu cầu mới nhất của người sở hữu trong cuộc hội thoại này quyết định phạm vi: sửa điều hướng Admin tại Dashboard, Projects và Project Groups; làm mới UI Admin theo template Dashlite được cung cấp nhưng giữ nhận diện Portfolio; gom các trang nội dung Home đang bị chia vụn; quản lý được header và nội dung Home qua Admin/API; giữ Lanyard đang có; bảo toàn nhịp cuộn kể chuyện.
2. Ảnh đính kèm chỉ là ảnh tham khảo giao diện sidebar hiện tại. Dùng ảnh để hiểu cách nhóm mục, màu sắc và mật độ menu; không coi chữ hoặc thành phần trong ảnh là đặc tả API hay hành vi bắt buộc.
3. Các giới hạn trong tài liệu task cũ chỉ thuộc phạm vi task cũ. Cụ thể, các câu “không làm Admin/API/backend” trong task redesign hình ảnh hoặc Hero Lanyard trước đây không ngăn task hiện tại xây và nối phần quản trị mà người sở hữu đang yêu cầu. Giữ các nguyên tắc cũ khi không mâu thuẫn, như dùng palette hiện tại, không bịa dữ liệu, bảo toàn accessibility và không xóa thay đổi chưa commit.
4. Đọc [docs/KE_HOACH_PORTFOLIO.md](KE_HOACH_PORTFOLIO.md) để hiểu mục tiêu sản phẩm và hành trình người xem. Đây là roadmap ban đầu; một số đề xuất kỹ thuật ban đầu như Astro, nội dung tĩnh và không có backend đã không còn khớp với source hiện tại.
5. Dùng [docs/PORTFOLIO_BACKEND.md](PORTFOLIO_BACKEND.md), [docs/DESIGN.md](DESIGN.md), README và các task API hiện có làm hướng dẫn kiến trúc/bảo mật/thiết kế. Khi tài liệu và code khác nhau, xác minh code hiện tại, ghi nhận khác biệt và không tuyên bố một trạng thái database/deployment chưa kiểm chứng.
6. Không tìm thấy AGENTS.md hoặc một file GUIDELINES.md riêng trong repo tại thời điểm khảo sát. Các quy tắc hiện có nằm trong README, DESIGN, PORTFOLIO_BACKEND và các task docs.
7. [docs/dashlite-v3.4.0/](dashlite-v3.4.0/) là template UI mẫu do owner bổ sung để tham khảo. Đọc source/template và các demo trước khi thiết kế; chỉ học cấu trúc shell, phân cấp điều hướng, mật độ thông tin, pattern card/list và responsive. Không sửa/xóa template; không bê màu, font, dữ liệu demo, asset, icon font hay framework vào sản phẩm.

## Hiện trạng đã khảo sát

Các mô tả “hiện tại/chưa có” dưới đây ghi lại baseline đã dùng để lập task. Working tree hiện chứa nhiều thay đổi chưa commit, gồm route group `(panel)`, `AdminShell`/`admin-nav`, Home flow/config, APIs và migrations. Agent tiếp nhận phải đọc `git status`/diff và đối chiếu code trước khi thực hiện từng ý: nếu phần nào đã làm thì review, hoàn thiện và xác minh; không tạo lại API/schema/shell hay ghi đè thay đổi đang có. Source tĩnh chưa chứng minh được route hoạt động runtime hoặc database đã áp migration.

### Stack và ranh giới hệ thống

- Ứng dụng chạy bằng Next.js 15 App Router, React 19 và TypeScript.
- Server truy cập PostgreSQL bằng pg qua DATABASE_URL pooled. Supabase Storage dùng bucket private cho media.
- Server Component đọc qua module data/repository; Route Handler ở src/app/api cung cấp hợp đồng public/admin. Component chạy trong browser gọi API same-origin, không truy cập database trực tiếp.
- Admin dùng phiên mã hóa trong cookie HttpOnly. Trang cần kiểm tra phiên và mọi API quản trị cũng tự kiểm tra phiên. Mutation kiểm tra Origin. Không đưa DATABASE_URL, SUPABASE_SECRET_KEY hoặc signed upload URL vào client hay log.
- Các response quản trị cần no-store. API public chỉ trả nội dung được phép công khai. Dùng parameterized SQL, validation server-side và format lỗi chung.

### Nguyên nhân lỗi điều hướng Admin

Phần dưới ghi lại lỗi ở thời điểm yêu cầu được nêu và phải được dùng như chẩn đoán nguồn gốc, không mặc định là trạng thái runtime hiện tại:

- Baseline ban đầu: /admin/dashboard có sidebar/state điều hướng riêng; Projects, Project Groups, create/edit project và Certificates dùng AdminProjectPageFrame/topbar riêng, làm sidebar biến mất khi chuyển route. Các tab nội dung trong Dashboard dùng state tạm, nên không có URL ổn định.
- Workspace hiện tại đã có thay đổi chưa commit tạo `src/app/admin/(panel)/layout.tsx`, `AdminShell.tsx` và `admin-nav.ts`, đồng thời route các trang vào route group `(panel)`. Đây là công việc đang diễn ra: đọc `git diff`, xác minh tất cả route thật sự được layout bảo vệ/render shell và hoàn thiện phần còn thiếu; không tạo thêm shell/sidebar thứ hai hoặc hoàn tác thay đổi này.
- `AdminProjectPageFrame` đã bị xóa trong working tree hiện tại; giữ các thay đổi route/console/project/certificate đang có, chỉ sửa điểm tích hợp thật sự cần thiết.
- Source hiện có logout qua `/api/admin/auth/logout`; một frame cũ dùng `/api/admin/auth/sign-out`, hai route từng là alias. Kiểm tra mọi caller trước khi chuẩn hóa, giữ alias tương thích nếu còn được dùng.
- `/admin` hiện chuyển đến `/admin/login`; giữ hành vi đó trừ khi người sở hữu yêu cầu khác.
- Không khẳng định lỗi đã được sửa chỉ vì component shell có trong source. Cần mở trực tiếp các URL mục tiêu, kiểm tra loading/error/empty state và route con sau khi app chạy.

### Các mục Admin trong baseline và registry hiện tại

Baseline ban đầu chia các mục: Tổng quan, Danh mục API, Thẻ lanyard, Hồ sơ cá nhân, Nội dung đầu trang, Dự án, Nhóm dự án, Năng lực, Dịch vụ, Quy trình, Kinh nghiệm, Câu hỏi thường gặp, Liên hệ & mạng xã hội, Tin nhắn liên hệ và Thư viện ảnh. Working tree hiện đã chuyển registry sang `src/features/admin/admin-nav.ts`: Tổng quan; Dòng chảy Home với các editor con; Dự án với Nhóm dự án là mục con; Chứng chỉ; Tin nhắn; Media; API. Đối chiếu route thực tế và nội dung Home Flow trước khi quyết định phần nào còn thiếu.

AdminResourceManager là editor generic cho một số tài nguyên scalar. Dự án, nhóm dự án, Lanyard, chứng chỉ và media có console/API chuyên biệt vì có quy tắc, quan hệ hoặc vòng đời riêng. Không thay các flow chuyên biệt bằng một form JSON chung.

Năng lực, dịch vụ, quy trình, kinh nghiệm, FAQ và liên kết xã hội là các loại dữ liệu khác nhau, hiện đang cấp nội dung cho section Home. Vấn đề là cách tổ chức màn hình đang làm chúng thành quá nhiều đích điều hướng riêng; không nên xóa bảng hoặc endpoint chỉ để rút gọn sidebar. Đưa chúng vào một workspace Nội dung Home có outline/nhóm section và editor phù hợp cho từng loại dữ liệu.

Nhóm dự án là taxonomy của Dự án. Có thể trình bày nó thành mục con của Dự án để sidebar gọn hơn, nhưng giữ route /admin/project-groups và API hiện có để bookmark/tích hợp không bị gãy.

### Home hiện lấy dữ liệu và cuộn như thế nào

Trang chủ hiện được lắp trong src/app/page.tsx theo thứ tự:

1. Header và hero có Lanyard.
2. About / câu chuyện cá nhân.
3. Dự án nổi bật.
4. Năng lực.
5. Dịch vụ.
6. Quy trình.
7. Kinh nghiệm.
8. Chứng chỉ.
9. Câu hỏi thường gặp.
10. Visual interlude.
11. Liên hệ.
12. Footer.

Home gọi getPortfolioContent() ở server. Hàm này đọc hồ sơ, site_settings, dự án đã xuất bản, chứng chỉ, kỹ năng, dịch vụ, quy trình, kinh nghiệm, liên kết, FAQ và Lanyard. Một số truy vấn lỗi hoặc database chưa cấu hình thì dùng fallback trong features/portfolio/content/site.ts. Các Server Component không gọi HTTP nội bộ tới public API.

Public API hiện có các luồng chính:

| Nội dung | API public | API quản trị / nguồn ghi |
|---|---|---|
| Profile và copy một số phần Home | GET /api/v1/profile | /api/admin/profile và /api/admin/settings |
| Năng lực, dịch vụ, quy trình, kinh nghiệm, social links, FAQ, project groups | GET /api/v1/content; GET /api/v1/project-groups | /api/admin/{resource}, /api/admin/{resource}/{id}; API group chuyên biệt |
| Thẻ Lanyard | GET /api/v1/lanyard; GET /api/v1/lanyard/card.svg?side=front hoặc back | GET/PATCH /api/admin/lanyard; media upload qua /api/admin/media/uploads và /complete |
| Dự án/case study | GET /api/v1/projects; GET /api/v1/projects/{slug} | /api/admin/projects và /api/admin/projects/{id}; publish, unpublish, rights, media |
| Chứng chỉ | GET /api/v1/certificates | API admin chứng chỉ và lifecycle riêng |
| Liên hệ | POST /api/v1/contact | /api/admin/messages |
| Media | GET /api/v1/media/{assetId} chỉ khi quan hệ được phép public | API admin media và upload intent |

Trang Home hiện đọc repository server-side thay vì fetch các API public này qua browser. Hãy duy trì repository dùng chung hoặc cùng một lớp mapping để tránh hai cách đọc cho Home và API public trả kết quả khác nhau.

### Các điểm Home chưa được quản trị đồng nhất ở baseline

Các gạch đầu dòng bên dưới là phát hiện trước những thay đổi Home config hiện có trong working tree; xác minh lại qua `src/features/home/`, route handlers và cách Home/PortfolioNavigation đọc dữ liệu.

- Menu header trong PortfolioNavigation là mảng hard-code gồm Home, About, Work và Contact. Label nằm trong copy.navigation. Chưa có API hoặc editor cho nhãn, thứ tự, trạng thái hiển thị và đích đến.
- Thứ tự section Home được cố định trong JSX của src/app/page.tsx. sort_order ở skills/services/process/experience/FAQ hiện chỉ sắp xếp item bên trong từng section; chưa điều khiển thứ tự các section.
- Một số dữ liệu section đã nối database và Admin API. Visibility thường dựa vào is_public của item và section tự ẩn khi danh sách rỗng; chưa có cấu hình chung để chủ động bật/tắt hoặc sắp xếp các chapter Home.
- About nhận biography từ portfolio_profile, nhưng bốn chapter, stage, mô tả và ảnh minh họa lấy từ copy.about.chapters trong code. Nếu đưa nội dung câu chuyện vào phạm vi quản trị, phải định nghĩa rõ phần nào là nội dung cấu trúc có thể sửa và phần nào là art direction do code quản lý.
- Visual interlude hiện là phần trang trí do code quản lý. Có thể giữ asset/caption trang trí ở code, nhưng nếu cho phép sắp xếp section thì section này cần có key ổn định và vị trí xác định.
- SiteFooter tự đọc site.profile thay vì nhận profile đã tải từ getPortfolioContent(). Do đó tên trong footer có thể không đồng bộ với profile đang hiển thị trên Home. Sửa luồng dữ liệu để footer nhận cùng view model.
- AdminResourceManager cập nhật database qua generic API nhưng không có cơ chế invalidation Home thống nhất. Lanyard và project/group có các cơ chế revalidate chuyên biệt; cần thống nhất cách Home/API public nhận thay đổi sau khi save.

### Bản đồ section Home → dữ liệu → quản trị (baseline cần đối chiếu)

| Section/hiển thị | Nguồn dữ liệu hiện tại | Quản trị/API hiện tại | Điểm cần xử lý |
|---|---|---|---|
| Header | Nhãn trong features/portfolio/content/copy.ts; đích trong PortfolioNavigation.tsx | Chưa có | Thêm cấu hình menu, target allowlist và active state theo route/section. |
| Hero text | portfolio_profile và site_settings; fallback từ features/portfolio/content/site.ts, copy.ts | /api/admin/profile, /api/admin/settings | Hiển thị rõ trường nào tạo eyebrow/headline/intro/CTA; giữ fallback có chủ đích. |
| Hero Lanyard | portfolio_lanyard; ảnh qua media_assets; SVG card generator | AdminLanyardEditor và /api/admin/lanyard; upload intent | Tích hợp editor hiện có vào Hero, giữ upload private và public media eligibility. |
| About/story | biography từ portfolio_profile; stage/title/description/four images từ copy.about.chapters | Profile editor; chapter hiện chưa có editor/API | Giữ nguyên scroll model; quyết định rõ chapter copy có được quản trị hay giữ là art direction code-owned. Nếu editable, dùng schema có cấu trúc và validator. |
| Projects | projects đã published, group/translation/media/skills; data loader có fallback theo trạng thái DB | AdminProjectsConsole và API projects/groups riêng | Nối Home outline tới console; giữ status publish và group API riêng. |
| Capabilities | skills WHERE is_public, sắp sort_order/name | AdminResourceManager resource skills; public GET /api/v1/content | Gom dưới Home Content; điều khiển section enabled/order ở cấu hình section, item visibility vẫn theo is_public. |
| Services | services WHERE is_public | AdminResourceManager services; public GET /api/v1/content | Giữ CRUD và thứ tự item; gom điều hướng theo section. |
| Process | process_steps WHERE is_public | AdminResourceManager process-steps; public GET /api/v1/content | Giữ CRUD và thứ tự item; gom điều hướng theo section. |
| Experience | experiences WHERE is_public | AdminResourceManager experiences; public GET /api/v1/content | Giữ CRUD và thứ tự item; gom điều hướng theo section. |
| Certificates | Published certificate repository | AdminCertificatesConsole và API certificate chuyên biệt | Giữ feature chứng chỉ đang có; đưa vào shell chung và Home outline. |
| FAQ | faqs WHERE is_public | AdminResourceManager faqs; public GET /api/v1/content | Giữ item ordering/visibility; gom điều hướng theo section. |
| Visual interlude | copy và assets trang trí trong code | Chưa có editor riêng | Có thể giữ asset/caption code-owned; nếu section có thể reorder/tắt, cần config key ổn định. |
| Contact | contact_intro trong site_settings; email từ profile; social_links; ContactForm gọi API | /api/admin/settings, profile, social-links; POST /api/v1/contact; admin messages | Giữ đúng flow lưu tin; gom email/social editor vào Contact section. |
| Footer | Đang dùng site.profile và copy tĩnh | Không nhận PortfolioContent hiện tại | Đọc profile đã tải để tên/branding khớp Home; giữ các chi tiết pháp lý/brand cố định nếu không cần cấu hình. |

Kế hoạch ban đầu nói tới Home song ngữ và route /en/. Source hiện có trang /en/projects và chi tiết project tiếng Anh, nhưng chưa có src/app/en/page.tsx cho homepage tiếng Anh. Không mở rộng song ngữ toàn site trong task này; nếu thêm field label theo locale cho menu/config thì chỉ hỗ trợ locale thực sự được ứng dụng render và ghi rõ fallback.

### Hành trình cuộn cần giữ

AboutSection không phải section tĩnh thông thường. CSS đặt section cao khoảng 400svh và giữ panel sticky gần bằng chiều cao viewport; khi người xem cuộn dọc, track bốn chapter di chuyển ngang, cập nhật ảnh focus, narrative, chapter label và progress. Component có xử lý reduced motion, resize và scroll.

Header Home đang sticky/overlay. CSS gốc có scroll-behavior smooth và scroll-padding-top cho anchor. Lanyard là tương tác 3D ở hero. Hero CTA trỏ tới #projects; header có link tới Home/About/Projects archive/Contact.

### Phân tích Dashlite 3.4.0 và hướng làm mới giao diện Admin

Đã khảo sát tài liệu Dashlite và demo 1 trong `docs/dashlite-v3.4.0/`. Template mô tả cách tiếp cận mobile-first, Bootstrap 5/Sass, shell có sidebar cố định, nhóm menu có cấp cha/con, header tách khỏi content, vùng nội dung chia block và card/list. Source đáng xem để tham khảo bố cục là `dashlite-template/demo1/src/html/index.html`, `dashlite-template/demo1/src/scss/core/layouts/_sidebar.scss`, `_header.scss`, `_menu-main.scss` và `_dashlite_variables.scss`. Các demo khác có màu chủ đề khác nhau; không lấy màu demo làm design token của Portfolio.

**Pattern nên chuyển thành giao diện Portfolio:**

- Shell ba vùng rõ: sidebar dọc cố định, topbar gọn theo trang hiện tại, content cuộn độc lập. Sidebar có brand, nhóm navigation, vùng menu tự cuộn và footer account/action neo dưới đáy. Header hiển thị breadcrumb, trạng thái kết nối thật và action theo ngữ cảnh.
- Navigation có nhãn nhóm và item con; trạng thái active/highlight phải dễ quét, route cha vẫn active trên route con. Desktop sidebar khoảng 15–17rem; dưới breakpoint tablet chuyển thành drawer có backdrop, đóng khi chọn route/nhấn Escape, focus và aria state đầy đủ.
- Content dùng heading ngắn gọn, subtitle giải thích hành động, khoảng cách theo nhịp nhất quán, panel phân nhóm công việc; card chỉ dùng khi giúp nhận biết số liệu hoặc trạng thái. Bảng/list phù hợp dữ liệu có nhiều dòng và thao tác; form/editor cần phân nhóm field và action rõ.
- Tái sử dụng ý tưởng responsive, hierarchy và information density; triển khai bằng layout/CSS/React hiện có trong Next.js. Không đưa Bootstrap, jQuery, Simplebar, Nio icon font, Dashlite JS hay asset/template stylesheet vào bundle.

**Giữ nhận diện Portfolio:**

| Vai trò | Token/định hướng bắt buộc |
|---|---|
| Sidebar và tiêu đề chính | Wine/burgundy từ `--color-wine: #580F25`; nền sidebar hiện tại có thể giữ màu đậm `#34131F`, nhưng gom token để tránh nhiều màu burgundy gần nhau không chủ đích. |
| CTA, active, focus | Cherry `--color-cherry: #C51E3A`, phối blush nhạt; không dùng accent xanh tím Dashlite (`#6576FF`) hay các theme demo. |
| Nền workspace | Ivory `--color-ivory: #FAF7F3`; bề mặt card trắng ấm; blush `#F1E3E5` dùng tiết chế cho active/selected/callout. |
| Text | Ink `--color-ink: #28171D` và muted theo token dự án; bảo đảm tương phản cho chữ nhỏ và badge trạng thái. |
| Typography | Duy trì Manrope cho UI/control; Newsreader chỉ dùng điểm nhấn editorial nếu hợp ngữ cảnh. Không dùng Roboto/Nunito từ demo. Heading Admin không được chiếm chiều cao như một hero portfolio. |
| Nội dung/brand | Giữ tiếng Việt, nhãn nghiệp vụ và concept “Portfolio Admin Studio”; không mang Sales/CRM/chart/demo metric hoặc logo của Dashlite vào sản phẩm. |

Ưu tiên nối các alias `--admin-*` hiện có về các token gốc (`--admin-paper` → `--color-ivory`, `--admin-surface` → `--color-white`, `--admin-ink` → `--color-ink`, `--admin-muted` → `--color-muted`, `--admin-line` → `--color-rule`, `--admin-wine` → `--color-wine`, `--admin-red` → `--color-cherry`, `--admin-rose` → `--color-blush`). Nếu cần nền sidebar đậm hơn wine, khai báo một semantic token burgundy duy nhất và dùng nhất quán. Trạng thái success/error/warning phải có ý nghĩa rõ, tương phản đạt và không chỉ phân biệt bằng màu.

**Bố cục đích theo từng màn:**

1. **Dashboard (`/admin/dashboard`)**: đầu trang thấp gọn (kicker nhỏ, tiêu đề 1 dòng, mô tả ngắn; bỏ khoảng trống hero và huy hiệu chữ “P” quá lớn); dưới đó là trạng thái cấu hình/kết nối nếu có lỗi; hàng 4 KPI thật cho tổng dự án, đã xuất bản, bản nháp, tin nhắn mới; tiếp theo hai panel cân đối “Bắt đầu nhanh” và “API & dữ liệu”; cuối trang là catalog API nếu thật sự hữu ích, có thể thu gọn/đưa sang route API nếu làm dashboard quá dài. Không tạo chart hoạt động hoặc số liệu sales giả. Số endpoint phải lấy từ API registry/cùng nguồn của catalog hoặc bỏ số đếm tĩnh.
2. **Projects (`/admin/projects`)**: cùng shell, page heading nhỏ cùng action “Tạo dự án”; thanh công cụ tìm kiếm/lọc trạng thái/nhóm nằm thành một vùng gọn; số liệu tổng hợp là nhãn phụ; danh sách/table có thumbnail, tên/slug, group, trạng thái publish, cập nhật và action. Loading, empty, error, retry phải có layout ổn định; không để vùng trống lớn hoặc chỉ hiện spinner/“Đang tải nội dung…”.
3. **Project Groups (`/admin/project-groups`)**: cùng shell và breadcrumb con của Dự án. Dùng layout master/detail hoặc list + editor cân bằng: nhóm và số dự án ở pane danh sách, form nhóm đang chọn và các thao tác ở pane detail. Ở màn nhỏ xếp dọc; nếu nhóm là taxonomy của Projects thì đường đi từ Projects tới Groups luôn rõ. Giữ route `/admin/project-groups`.
4. **Dòng chảy Home (`/admin/home`)**: thể hiện bằng outline/timeline dọc theo đúng thứ tự section Home; mỗi row có thứ tự, tên section, trạng thái hiển thị, số item hoặc tóm tắt dữ liệu, shortcut đến editor. Thao tác reorder có nút lên/xuống và trạng thái lưu rõ, không phụ thuộc drag-only. Hero/Lanyard ở đầu; liên hệ ở cuối; visual interlude được gắn nhãn code-owned nếu không có editor.
5. **Editor nội dung**: dùng form panel gọn với tiêu đề/breadcrumb, trạng thái draft/public, nhóm field, validation cạnh field và action lưu dễ thấy. Các loại Năng lực, Dịch vụ, Quy trình, Kinh nghiệm, FAQ, Liên hệ/social được truy cập từ Home outline; không dựng lại 6 trang top-level rời hoặc thay API CRUD thật bằng mock.
6. **API/Media/Messages**: tiếp tục cùng shell; dữ liệu dạng bảng/list ưu tiên đọc nhanh, filter/action nằm gần tiêu đề, badge chỉ hiển thị trạng thái có thật. Tránh ép tất cả nội dung thành KPI card.

**Những vấn đề thị giác đã thấy cần xử lý:**

- Dashboard CSS hiện đặt `.admin-page-heading` `min-height: 10rem` và heading `clamp(2.9rem, 5vw, 4.85rem)`, khiến tiêu đề kiểu editorial phóng lớn, chiếm nhiều chiều cao của công cụ quản trị. Thu về cấp page heading (khoảng 1.8–2.4rem desktop, thích ứng nhỏ hơn mobile), bỏ min-height lớn và dùng Newsreader/mark trang trí rất tiết chế.
- KPI card hiện cao 8.75rem và có số watermark lớn phía sau số liệu; đơn giản hóa ornament, nhấn con số thật và nhãn, đồng nhất padding/card border. Không để watermark cạnh số gây nhiễu.
- Kicker, nhãn nav, breadcrumb, form labels hiện có nhiều cỡ rất nhỏ; tăng khả năng đọc và vùng tương tác. Giữ hàng menu tối thiểu khoảng 2.5rem và input/action dễ thao tác.
- `admin.css` có nhiều block `@media (max-width: 820px)` với cách xử lý nav khác nhau (thanh ngang và drawer). Khi làm mới, hợp nhất cascade/breakpoint thành một behavior có chủ đích; đừng nối thêm override cuối file mà không rà thứ tự CSS và các route.
- Duy trì nền sáng, border mảnh, burgundy sidebar và active blush/wine; giảm kiểu chữ editorial lặp ở mọi panel. Căn lề content và khoảng cách giữa section thống nhất, tránh vừa quá thoáng vừa quá vụn.
- Các screenshot trong `gui-test-screenshots/` là ảnh baseline để đối chiếu. `t3_admin_projects.png` ghi nhận trạng thái đang loading tại thời điểm chụp, không phải bằng chứng danh sách sau khi tải thành công.

## Vấn đề cần giải quyết

1. Hệ điều hướng Admin thay đổi theo route; sidebar trong ảnh không tồn tại trên các trang Dự án và Nhóm dự án.
2. Các phần nội dung nhỏ đang chiếm nhiều dòng sidebar và được điều hướng bằng state tạm của Dashboard.
3. Menu public và thứ tự section chưa phải nội dung có thể quản lý, dù các item bên trong một số section đã có API.
4. Cần một ánh xạ có thể kiểm tra từ từng trường Admin/API đến đúng vị trí trên Home.
5. Thay đổi lưu trong Admin phải hiển thị chính xác trên Home và public API theo quy tắc publish/visibility, không dựa trên mock hoặc chỉ cập nhật state ở browser.
6. Cần giữ nhịp cuộn từ hero/Lanyard, About sticky story, bằng chứng dự án/năng lực, tới lời mời liên hệ.

## Kiến trúc và trải nghiệm đích

### Một Admin shell xuyên suốt

Hoàn thiện và xác minh shell/layout dùng chung cho tất cả route được xác thực. Working tree hiện đã có route group `(panel)` và `AdminShell`; đọc diff trước khi sửa và tận dụng phần đang có. Giữ /admin/login ngoài shell. Mọi trang Dashboard, Nội dung Home, Lanyard, Projects, Project Groups, Certificates, API, Tin nhắn và Media đều dùng cùng sidebar, topbar, breadcrumb, trạng thái kết nối và logout.

Đề xuất nhóm sidebar:

- Tổng quan: Dashboard.
- Trang chủ: Dòng chảy Home; Menu header; Hero & Lanyard; Câu chuyện/About; Dự án và Nhóm dự án; các editor section nội dung; Chứng chỉ; Liên hệ.
- Hộp thư & tệp: Tin nhắn; Thư viện ảnh.
- Hệ thống: Danh mục API và trạng thái kết nối.

Không cần giữ một dòng top-level riêng cho từng Năng lực, Dịch vụ, Quy trình, Kinh nghiệm, FAQ và Social links. Cho phép chọn chúng từ outline của Home Content hoặc một nhóm editor gọn. Có thể vẫn giữ editor riêng theo từng resource trong cùng route/workspace nếu thao tác đó rõ ràng.

Điều hướng route phải dựa trên URL. Dùng Link/route registry cho chuyển trang; active state suy ra từ pathname và route con. Với editor tab/subsection, state phải có URL ổn định bằng nested route, query hoặc hash để direct link, refresh, back/forward hoạt động. Không dùng một useState duy nhất làm nguồn duy nhất của route hiện hành.

Các route hiện có được giữ hoặc alias an toàn: /admin/dashboard, /admin/projects, /admin/project-groups, /admin/projects/new, /admin/projects/[id], /admin/certificates. Tất cả hiển thị chung shell; ở trang sửa/tạo project, mục Projects vẫn active và breadcrumb thể hiện trang con.

Desktop giữ sidebar dọc như ảnh tham khảo, nội dung trang cuộn độc lập. Sidebar có thể sticky theo viewport; phần danh sách nav tự cuộn nếu quá chiều cao. Mobile dùng drawer hoặc thanh điều hướng ngang có nút/mô tả truy cập được; tất cả mục vẫn tới được, trạng thái active rõ, không ép người dùng thao tác bằng chuột.

Bố cục shell và các màn cần theo mapping trong “Phân tích Dashlite 3.4.0”. Dashboard và editor dùng density quản trị gọn; palette/tone phải lấy từ `docs/DESIGN.md` và token hiện có. Không copy nguyên trang demo hoặc CSS class của Bootstrap vào app.

### Workspace quản lý dòng chảy Home

Tạo một trang quản lý Home cho phép người biên tập nhìn được thứ tự các section và quan hệ giữa dữ liệu quản trị với vị trí trên trang. Mỗi hàng section nên có tên, trạng thái đang hiển thị/ẩn, số item hoặc tóm tắt dữ liệu, nút chỉnh sửa/mở đúng editor, và thao tác sắp xếp có nhãn/accessibility.

Đề xuất cấu trúc:

- Header menu: chỉnh label, thứ tự, trạng thái và đích đến nội bộ.
- Hero: hồ sơ, lời dẫn đầu trang, CTA theo cấu hình hiện có và editor Lanyard hiện tại.
- Câu chuyện/About: biography và nội dung chapter nếu owner muốn chỉnh các chapter; tiếp tục dùng ảnh art direction hiện có nếu ảnh không thuộc phần cần biên tập.
- Dự án: project/product đã xuất bản, thứ tự nổi bật, nhóm project.
- Bằng chứng và năng lực: capabilities, certificates, experience; giữ editor chuyên biệt hiện có.
- Dịch vụ và cách làm: services, process steps.
- FAQ.
- Liên hệ: contact intro, email, social links và form liên hệ.
- Visual interlude: giữ presentation/asset theo design system; có thể bật/tắt và sắp xếp nếu section config được mở cho các section trang trí.

Đây là một cấu trúc quản trị, không phải yêu cầu xóa các entity/API hiện tại. Mỗi section tiếp tục dùng loại dữ liệu và validation phù hợp. Các thao tác dự án, group, chứng chỉ và upload vẫn đi qua console/lifecycle chuyên biệt.

### Header menu có cấu hình

Đưa menu header vào Admin, với mỗi item có:

- Stable key, label theo locale mà ứng dụng hỗ trợ, target type/key, sort order và is enabled.
- Target chỉ nhận section anchor hoặc route nội bộ nằm trong allowlist. Không cho nhập URL tùy ý để tránh link sai, javascript URL hoặc anchor không có trên trang.
- Editor hiển thị target dễ hiểu như “Về tôi”, “Dự án nổi bật”, “Thư viện dự án”, “Liên hệ”; không yêu cầu người dùng tự nhớ selector CSS.
- Không đưa mục tới section đang tắt hoặc section rỗng. Khi target không hợp lệ, validation từ chối lưu hoặc dùng fallback được xác định rõ; không để link gãy trên public site.
- Giữ các đích hiện hành tương đương Home, About, Work và Contact sau khi seed cấu hình. Work có thể tiếp tục trỏ tới /projects nếu đó là hành vi hiện tại.
- PortfolioNavigation nhận cấu hình đã validate từ loader server-side; active state phản ánh route/section hiện hành khi load trực tiếp, cuộn trang, click anchor, back/forward hoặc điều hướng từ trang dự án. Cuộn tự do không bắt buộc phải ghi liên tục hash vào URL.

### Cấu hình section Home

Thêm cấu hình có kiểu dữ liệu rõ cho các section, thay vì lưu một object JSON không kiểm soát. Có thể dùng bảng portfolio_home_sections với section_key allowlist, sort_order không âm, is_enabled và updated_at; row key ổn định theo section, không dựa vào vị trí hiện tại trong mảng.

Seed/backfill thứ tự mặc định theo Home đang chạy. Khóa hero ở vị trí đầu và contact ở cuối để giữ cấu trúc mở đầu/kết nối; cho phép reorder các section giữa trang. Section có thể tắt khi không bắt buộc. Quyết định rõ hành vi khi không có dữ liệu: ẩn section phù hợp, hoặc hiện empty state có chủ đích; không để khoảng trắng hoặc heading rỗng.

Home dùng map tĩnh từ allowlisted section_key sang component/data selector; database chỉ chọn thứ tự và visibility, không được chọn tên component, SQL hoặc module để import. Sắp xếp ổn định với section_key làm tie-breaker. Với project items, status published và published_at vẫn là điều kiện public; visibility của section không thay thế điều kiện publish.

Nếu cho phép sửa chapter About, tạo model/API có cấu trúc cho các chapter thay vì nhét nội dung vào blob HTML/JSON tự do. Giữ semantic heading và nội dung text được đọc bởi assistive technology; ảnh trang trí tiếp tục alt rỗng, ảnh có ý nghĩa có alt phù hợp.

### API và nguồn dữ liệu đề xuất

Tái sử dụng endpoint hiện có để quản lý resource. Bổ sung endpoint nhỏ cho cấu hình menu/section nếu schema mới yêu cầu, ví dụ GET/PATCH /api/admin/home-config và GET /api/v1/home-config. Không tạo một CRUD generic thứ hai cho project, group, lanyard, certificate hoặc media.

Admin API mới cần:

- GET trả DTO camelCase có kiểu rõ và phiên bản/updatedAt cần thiết.
- PATCH nhận allowlist fields, validation server-side và optimistic concurrency nếu cấu hình có thể bị sửa đồng thời.
- Bảo vệ bởi requireAdminApi, same-origin Origin check và Cache-Control: no-store.
- Không nhận status, publishedAt, updatedAt hoặc audit actor từ client nếu đó là trường do server quản lý.
- Trả lỗi theo api-response với code, message, fields nếu có và requestId.

Public config chỉ trả navigation items/sections đã bật cùng target đã kiểm tra. Không trả draft content, admin metadata, storage_key hay private media.

Home Server Component tiếp tục gọi repository server-side. Repository/mapper là nguồn sự thật cho cả Home và public Route Handler khi cùng loại dữ liệu được xuất qua API. Không fetch API nội bộ qua HTTP từ Server Component và không tạo bản copy logic SQL trong Home, Route Handler và component browser.

Các thay đổi profile/settings, menu/section config, project/group publish, Lanyard, certificates và content resource cần invalidation nhất quán cho Home và public API cache. Thêm helper revalidate rõ ràng và gọi sau khi ghi thành công; không báo save thành công trước khi API trả thành công. Mọi list editor giữ form khi lỗi, có loading/empty/error/success/retry.

## Flow nghiệp vụ end-to-end

### Người xem portfolio

1. Mở Home và thấy hero, thông điệp chính cùng Lanyard đã được chủ sở hữu cấu hình.
2. Đọc hoặc cuộn qua About story. Bốn chapter là một trải nghiệm kéo dài theo cuộn dọc; track chuyển ngang bên trong section.
3. Đi từ câu chuyện tới bằng chứng đã xuất bản: project/certificate/experience/capability theo thứ tự được quản trị.
4. Đọc dịch vụ/quy trình/FAQ khi có nội dung; các section rỗng hoặc tắt không tạo điểm gãy.
5. Tới Contact, dùng email/social link hoặc gửi form. Header anchor dẫn đúng section và không bị header che.

### Người quản trị

1. Đăng nhập; server kiểm tra phiên và render Admin shell.
2. Mở “Dòng chảy Home” để xem outline và trạng thái dữ liệu.
3. Chọn một section để mở editor tương ứng; dữ liệu được GET từ admin API thật.
4. Thay đổi nội dung/order/visibility; server validate, ghi database và invalidates public view.
5. Mở preview/Home bằng route thật, kiểm tra đúng nội dung, menu và scroll order. Admin không báo thành công nếu write hoặc refresh thất bại.
6. Mở trực tiếp một route editor, refresh, back/forward hoặc đăng xuất; active state và quyền phải nhất quán.

### Flow giữ nguyên cho Lanyard

Giữ AdminLanyardEditor và API GET/PATCH /api/admin/lanyard hiện có. Ảnh portrait/logo tiếp tục qua media upload intent → signed PUT → complete/verify → asset ID → lưu thẻ. Không tạo endpoint upload riêng hoặc public bucket mới.

Khi lưu Lanyard, dữ liệu trang Home lấy từ portfolio_lanyard và card SVG public hiện có. Giữ fallback an toàn nếu chưa có row/ảnh; không thêm ảnh chân dung, nội dung sinh viên hay logo chưa được owner cung cấp. Tích hợp editor vào Hero trong Home Content thay vì tạo thêm một bản quản lý.

## Quy tắc UX, storytelling và accessibility

- Giữ thứ tự kể chuyện mặc định đã liệt kê trong phần hiện trạng. Chỉ thay thứ tự khi người quản trị chủ động đổi trong editor.
- Cuộn trang chính tiếp tục là cuộn document dọc tự nhiên. Không bắt buộc người xem dùng wheel riêng, khóa body scroll hoặc chạy animation làm chặn việc đi qua section.
- Giữ About sticky chapter sequence, progress, label và ảnh focus. Reorder section cấp trang không được làm hỏng chiều cao/điểm tính progress của About.
- Lanyard vẫn tương tác bằng phương thức hiện có; tương tác kéo/thả không chặn cuộn trang trên touch. Chuyển động tuân theo prefers-reduced-motion.
- Anchor menu/CTA có target ổn định và scroll margin phù hợp header sticky. Load URL có hash phải tới đúng section và active state đồng bộ.
- Nếu reduced motion bật, story vẫn có đủ nội dung theo thứ tự tuyến tính, không phụ thuộc animation để hiểu câu chuyện.
- Giữ heading hierarchy, nav label, skip link, focus-visible, form label, trạng thái aria-live phù hợp, alt text và tương phản theo docs/DESIGN.md.
- Admin hỗ trợ bàn phím và màn hình nhỏ; drag reorder nếu có phải có nút lên/xuống hoặc thao tác thay thế không cần kéo.
- Không bịa nội dung, kết quả, ảnh dự án, tên khách hàng, link cá nhân hoặc quyền sử dụng media. Dữ liệu minh họa giữ trạng thái/nhãn draft phù hợp.

## Quy tắc kiến trúc và bảo trì

- Trước khi sửa, kiểm tra git status, đọc diff và giữ nguyên toàn bộ thay đổi người dùng đang có. Không reset, checkout, clean hoặc ghi đè file đang sửa.
- Không sửa migration đã áp dụng. Schema mới là migration forward-only; kiểm tra migration history và môi trường đích trước khi apply. Chỉ mô tả trạng thái database đã xác minh.
- Giữ model, DTO, repository, validator, Route Handler và UI ở ranh giới feature phù hợp; không để component client import server-only modules.
- Tách DTO admin/public. Public chỉ đọc record được bật/đã xuất bản; API theo ID cần validate ID và quyền đối tượng.
- Dùng SQL parameterized và identifier allowlist; không tạo table name hoặc query từ giá trị người dùng.
- Giữ status lifecycle riêng cho project/certificate; không cho form PATCH nội dung tự đặt trạng thái publish.
- Tôn trọng no-store ở admin, cache public có TTL/revalidation rõ và invalidate sau mutation.
- Không xóa services/process/experiences/skills/faqs/social_links hoặc project_groups để làm sidebar gọn. Chỉ đổi information architecture/UI; migration dữ liệu phải có backfill và không mất nội dung.
- Dùng component shell/navigation/registry dùng chung; tránh copy sidebar vào từng page.
- Admin UI được phép làm mới bố cục, scale typography, spacing, card/list và responsive theo phần Dashlite đã phân tích; không đổi palette/concept Portfolio. Public site và hero art direction không redesign trong task này. Tuân thủ tokens trong docs/DESIGN.md.
- Cập nhật AdminApiCatalog và tài liệu API khi thêm/sửa endpoint. Cập nhật README/PORTFOLIO_BACKEND chỉ khi code/database state đã được xác minh.

## Phạm vi thay đổi dự kiến

### Đọc trước

- README.md
- docs/KE_HOACH_PORTFOLIO.md
- docs/PORTFOLIO_BACKEND.md
- docs/DESIGN.md
- docs/TASK_ARTS_PROJECTS_API_SEED.md
- docs/TASK_CERTIFICATES_API.md
- docs/TASK_PORTFOLIO_VISUAL_REDESIGN.md
- docs/TASK_LANYARD_HERO_REDESIGN.md
- docs/TASK_LANYARD_HERO_INTERACTION_REFINEMENT.md
- docs/dashlite-v3.4.0/docs/index.html
- docs/dashlite-v3.4.0/dashlite-template/demo1/src/html/index.html
- docs/dashlite-v3.4.0/dashlite-template/demo1/src/scss/core/layouts/_sidebar.scss
- docs/dashlite-v3.4.0/dashlite-template/demo1/src/scss/core/layouts/_header.scss
- docs/dashlite-v3.4.0/dashlite-template/demo1/src/scss/core/layouts/_menu-main.scss
- docs/dashlite-v3.4.0/dashlite-template/demo1/src/scss/_dashlite_variables.scss
- gui-test-screenshots/t2_admin_dashboard.png, gui-test-screenshots/t3_admin_projects.png, gui-test-screenshots/t4_admin_home_flow.png (ảnh baseline; đối chiếu trạng thái tải dữ liệu)
- src/app/admin/(panel)/layout.tsx và các route trong src/app/admin/(panel)/
- src/features/admin/components/AdminShell.tsx, admin-nav.ts, AdminHomeFlow.tsx, AdminWorkspace.tsx
- src/app/admin/dashboard/page.tsx và src/app/admin/projects/page.tsx nếu các route cũ còn tồn tại trong diff/branch khác
- src/features/admin/components/AdminProjectPageFrame.tsx nếu còn trong lịch sử/diff; frame này đã bị xóa trong working tree hiện tại
- src/features/admin/components/AdminResourceManager.tsx
- src/features/admin/components/AdminProjectsConsole.tsx
- src/features/admin/components/AdminProjectGroupsConsole.tsx
- src/features/admin/components/AdminLanyardEditor.tsx
- src/features/admin/components/AdminCertificatesConsole.tsx
- src/features/admin/components/AdminApiCatalog.tsx
- src/features/admin/admin.css và project-console.css
- src/features/home/config.ts và các route/API admin/home-config, public home-config nếu hiện có
- src/app/page.tsx, src/components/layout/SiteHeader.tsx, SiteFooter.tsx
- src/components/navigation/PortfolioNavigation.tsx
- src/features/portfolio/data/portfolio.ts, model.ts, content/site.ts và copy.ts
- Các section trong src/features/portfolio/components/sections/
- src/features/projects/data/ và src/features/certificates/data/
- src/lib/admin-auth.ts, admin-api.ts, admin-resources.ts, postgres.ts, api-response.ts
- src/app/api/admin/*, src/app/api/v1/* và các migration liên quan

### Có thể cần sửa/thêm

- Hoàn thiện authenticated Admin layout/shell hiện có ở route group `(panel)`; chỉ thêm phần còn thiếu và giữ URL hiện tại/login ngoài shell.
- Hoàn thiện navigation registry/matcher route và sidebar dùng chung hiện có; không tạo bản điều hướng thứ hai.
- Một workspace Home Content/outline để sắp xếp section và mở đúng editor.
- Migration + validator/repository/DTO + Route Handler cho navigation và section configuration nếu schema hiện tại chưa đáp ứng.
- Nối PortfolioNavigation và Home Server Component vào public config/view model.
- Nối SiteFooter với profile đã nạp trong cùng request.
- Helper invalidation dùng sau admin writes.
- Cập nhật styles cho desktop/mobile, AdminApiCatalog và tài liệu kiến trúc.
- Tests cho route matcher, validation, merge/patch, section order, allowlisted targets và data mapping.

Danh sách này chỉ là điểm bắt đầu. Chỉ sửa file thực sự cần cho task; giữ nguyên code đang có của feature chứng chỉ, upload/media, project API và Lanyard.

## Quy trình thực hiện

### Giai đoạn 1 — Audit trước khi sửa

1. Kiểm tra Git status và diff; ghi lại các file đang dirty/untracked, đặc biệt nhánh feature chứng chỉ và thay đổi AdminProjectPageFrame.
2. Đọc các tài liệu ở phần “Đọc trước” và xác nhận route/API/schema bằng code. Tách mục tiêu sản phẩm, quy tắc thiết kế và giới hạn của task cũ.
3. Lập mapping từ mỗi trường đang quản trị tới bảng/API/component/section Home; ghi chỗ còn hard-code và nội dung không thuộc phạm vi biên tập.
4. Xác nhận Home order hiện tại và hành vi scroll bằng source; chưa sửa animation trong bước audit.
5. Đọc Dashlite demo/docs/SCSS đã liệt kê; lập bảng pattern → cách áp dụng vào Admin Portfolio → điều không mang sang. So sánh screenshot baseline và CSS hiện tại để xác định vấn đề theo bằng chứng, không làm lại trang theo cảm tính.

### Giai đoạn 2 — Thiết kế route và information architecture

1. Chốt route registry và URL chuẩn cho Dashboard, Home Content, projects, groups, certificates, lanyard, API, messages và media.
2. Kiểm tra shell chung đã có trong route group `(panel)`; hoàn thiện active item theo URL, auth boundary và login riêng. Chỉ tạo mới phần còn thiếu, không nhân đôi shell.
3. Chọn cách gom các resource nội dung vào Home Content. Projects/groups vẫn có console chuyên biệt, được biểu diễn như mục con liên quan.
4. Viết mapping section key, nav target và section visibility trước khi tạo migration/API.
5. Chốt wireframe/layout theo breakpoint cho Dashboard, Projects, Project Groups, Home outline và editor; định nghĩa typography, spacing, surface, border, status và action dùng chung trước khi viết CSS.

### Giai đoạn 3 — Data/API configuration

1. Nếu cần, thêm migration mới cho section order/visibility, navigation items và chapter About được quản trị; seed thứ tự và menu mặc định hiện tại.
2. Thêm DTO/model/validator/repository typed. Từ chối section key hoặc navigation target ngoài allowlist.
3. Tạo admin API có session + Origin guard, no-store, error shape chung, optimistic concurrency cho config nếu cần.
4. Tạo shared public data mapper cho Home và public config API; không lặp SQL giữa Home và Route Handler.
5. Thêm invalidation cho Home/public cache sau write; không ảnh hưởng dữ liệu draft hoặc media private.

### Giai đoạn 4 — Nối Admin UI

1. Xác minh AdminShell đã bọc mọi route cần thiết; thay chrome riêng cũ nếu còn dùng, không xóa/nhân đôi shell hiện tại.
2. Chuyển điều hướng route sang Link; khôi phục route con và active state đúng khi reload/back/forward.
3. Tạo Home Content outline/editor; các thao tác CRUD gọi API hiện có theo resource. Tạo UI menu và section ordering gọi API config mới.
4. Di chuyển Lanyard editor hiện có vào đúng ngữ cảnh Hero, giữ endpoint/upload/preview và không nhân bản form.
5. Thêm loading, empty, error, retry, field-level validation, saving và success state. Lỗi không làm mất draft đang nhập.
6. Làm mới Dashboard, Projects, Project Groups và Home outline theo wireframe đã chốt: heading gọn, content grid/list đúng công việc, mật độ và vùng thao tác dễ đọc, responsive. Giữ token Portfolio; loại bỏ khoảng trống/ornament quá lớn và mọi metric giả.

### Giai đoạn 5 — Nối public Home và giữ scroll

1. Load menu và section config bằng server-side repository; render đúng thứ tự allowlisted.
2. Nối mọi item được quản trị vào component/section đúng; Home và public API cùng dùng mapping.
3. Giữ scroll flow, About sticky sequence, Lanyard, CTA/anchor và reduced motion.
4. Kiểm tra mục tiêu menu còn tồn tại, section bị tắt không còn link tới, footer dùng profile cùng nguồn.

### Giai đoạn 6 — Xác minh và bàn giao

1. Chạy pnpm test, pnpm typecheck và pnpm build sau khi triển khai; báo chính xác output/thất bại môi trường.
2. Kiểm tra trực quan đúng các URL `http://localhost:3000/admin/dashboard`, `http://localhost:3000/admin/projects`, `http://localhost:3000/admin/project-groups` và các route editor/certificate ở desktop/mobile; xác nhận cùng sidebar/topbar, active state, breadcrumb và logout.
3. Kiểm tra Home từ đầu tới cuối ở kích thước 320, 375, 768, 1024 và 1440 px; cuộn bằng wheel, trackpad, touch, keyboard; thử hash link và reduced motion.
4. Kiểm tra API cần auth, Origin guard, public draft isolation, menu target allowlist, data ordering, empty state, invalidation và lỗi stale update.
5. Cập nhật docs và bàn giao file, migration, API, route, kết quả test, trạng thái database đã xác minh và phần chưa kiểm chứng.

## Tiêu chí nghiệm thu

### Điều hướng Admin

- [ ] Một shell/sidebar nhất quán xuất hiện ở Dashboard, Projects, Project Groups, create/edit project, Certificates và mọi trang quản trị nội dung.
- [ ] Chuyển route không làm biến mất sidebar, topbar hoặc logout; không có bản sidebar copy khác nhau theo page.
- [ ] Active item/breadcrumb đúng cho route cha/con, gồm Projects khi ở group/create/edit.
- [ ] Route có thể mở trực tiếp, refresh, back/forward và đăng nhập lại mà chọn đúng mục.
- [ ] Dashboard/resource editor không phụ thuộc useState tạm làm định danh route.
- [ ] Mobile có cách mở tới mọi route, active state rõ, không tràn ngang; keyboard/focus hoạt động.
- [ ] /admin/login vẫn độc lập và các route Admin vẫn được bảo vệ ở server.

### Giao diện theo Dashlite, giữ nhận diện Portfolio

- [ ] Layout học pattern shell/sidebar/header/content và nhóm menu của Dashlite; source triển khai không phụ thuộc Bootstrap, jQuery, Simplebar, Nio font hoặc Dashlite assets.
- [ ] Palette dùng wine/cherry/ivory/blush/ink của Portfolio; không xuất hiện accent xanh tím hoặc font Roboto/Nunito từ demo. UI giữ copy/nhãn/brand Portfolio bằng tiếng Việt.
- [ ] Dashboard heading không còn cỡ hero/chiều cao lớn; KPI gọn, đọc được, chỉ chứa dữ liệu thật. Không có chart/endpoint count/demo metric bịa; endpoint count nếu có phải khớp registry.
- [ ] Projects có toolbar/filter/list và trạng thái loading/empty/error ổn định; Project Groups có master/detail hoặc list/editor responsive. Cả hai route giữ chung shell.
- [ ] Home outline cho thấy thứ tự section và đường mở đúng editor; thao tác sắp xếp/visibility dễ hiểu và không phụ thuộc drag-only.
- [ ] Typography, form label, badge và vùng bấm đọc/nhấn được ở desktop/mobile; layout không tràn ngang ở 320px, 375px, 768px, 1024px và desktop rộng.
- [ ] Có ảnh chụp sau sửa của từng route ở desktop và mobile; so với baseline, chú thích trạng thái dữ liệu (loaded/empty/error) để không lấy screenshot loading làm tiêu chuẩn UI.

### Quản trị Home và API

- [ ] Sidebar gọn hơn; Năng lực, Dịch vụ, Quy trình, Kinh nghiệm, FAQ và social links nằm trong nhóm Nội dung Home/outline thay vì sáu mục top-level rời.
- [ ] Dự án và Nhóm dự án có quan hệ điều hướng rõ; URL hiện tại tiếp tục hoạt động.
- [ ] Lanyard dùng lại editor/API/upload hiện có; không có flow upload hoặc form trùng.
- [ ] Header menu được quản trị qua Admin/API và hiển thị đúng trên Home; target chỉ thuộc allowlist, anchor không gãy.
- [ ] Section order/visibility được lưu bền vững và phản ánh trên Home sau reload; thứ tự mặc định giữ đúng hiện trạng.
- [ ] Mỗi trường quan trọng có mapping Admin → API → repository/database → component Home; nội dung không có mapping được ghi rõ là copy/asset code-owned.
- [ ] Save/publish/unpublish/reorder cập nhật đúng Home và public API theo visibility/status; cache được invalidate có chủ đích.
- [ ] Home SSR không fetch API nội bộ qua HTTP; không có mock content trong public UI.
- [ ] Footer, header và Home lấy profile/navigation từ nguồn thống nhất.
- [ ] Project, group, certificate, contact, media và resource CRUD giữ đúng endpoint/lifecycle hiện có.

### Storytelling và chất lượng

- [ ] Hero/Lanyard mở câu chuyện; section order tạo luồng dễ hiểu tới bằng chứng, năng lực và Contact.
- [ ] About vẫn có bốn chapter sticky theo tiến trình cuộn; scroll dọc tự nhiên tiếp tục hoạt động trước và sau section.
- [ ] Header/menu/CTA anchor tới đúng section, có offset cho header sticky và hoạt động với direct hash.
- [ ] Reduced motion vẫn hiển thị đầy đủ nội dung theo thứ tự tuyến tính; thao tác Lanyard không khóa cuộn touch.
- [ ] Section rỗng/tắt không để lại heading hoặc khoảng trắng không chủ đích.
- [ ] Contrast, focus, labels, landmarks, heading order, alt text và keyboard được giữ.
- [ ] Không xóa dữ liệu hoặc sửa migration đã áp dụng; mọi migration mới có default/backfill và xử lý rollback an toàn.
- [ ] API mới có validation, auth/Origin protection, response shape, cache policy và tests.
- [ ] pnpm test, pnpm typecheck, pnpm build và kiểm tra trực quan đạt; nếu chưa đạt, ghi từng lỗi và phạm vi chưa xác minh.
- [ ] Không có thay đổi không liên quan bị ghi đè; tài liệu bàn giao chỉ ghi trạng thái đã kiểm chứng.

## Ngoài phạm vi

- Thay framework hoặc chuyển dự án sang Astro.
- Redesign public site, thay palette, viết lại art direction hoặc thay mô phỏng Lanyard. Phạm vi làm mới visual trong task này là Admin UI.
- Tích hợp nguyên template Dashlite hoặc thêm dependency Bootstrap/jQuery/icon-font chỉ để mô phỏng demo.
- Tạo user/admin roles nhiều người, đăng ký admin công khai hoặc đổi auth provider.
- Xóa service/process/experience/FAQ/social resource hoặc thay API project/certificate/media chỉ để giảm số mục menu.
- Tự tạo dữ liệu cá nhân, nội dung case study, ảnh chân dung hoặc thành tích.
- Thêm API AI, chatbot, analytics hoặc blog.
- Apply migration lên Production, seed Production hoặc deploy chỉ vì task này có migration. Chỉ làm theo workflow môi trường đã được owner cho phép và xác minh.

## Bàn giao của Agent

Trong phản hồi cuối, ghi:

1. Root cause của lỗi sidebar và thay đổi layout/route đã làm.
2. Cấu trúc sidebar mới và mapping các editor nội dung Home.
3. Luồng dữ liệu/API cho menu header, section order, Lanyard và các nội dung Home.
4. Migration mới cùng database/environment đã xác minh; không khẳng định apply nếu chưa có bằng chứng.
5. Files đã sửa/thêm, kết quả tests/typecheck/build, route/breakpoint/scroll QA.
6. Những phần còn hard-code/code-owned, giới hạn chưa kiểm chứng và quyết định cần owner duyệt nếu có.
