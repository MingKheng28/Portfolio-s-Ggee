# Task: Tích hợp API và quản trị Certificate cho Portfolio

## Mục tiêu

Thêm một thư viện chứng chỉ, bằng cấp và giấy khen do admin quản lý. Mỗi mục công khai được trình bày bằng ảnh; tiêu đề nội bộ, loại chứng nhận, trạng thái xuất bản và thứ tự chỉ phục vụ quản trị. Ảnh dùng cùng hệ thống upload và media của portfolio, lưu trong Supabase Storage private; PostgreSQL lưu metadata và quan hệ.

Đây là task end-to-end: migration → database → API/server data → giao diện admin → API/ảnh công khai → gallery trên Home → kiểm tra và cập nhật tài liệu. Không chỉ thêm một endpoint hoặc giao diện giả.

## Đọc trước khi làm

Đọc theo thứ tự:

1. `README.md` — cách chạy, cấu trúc hiện tại, biến môi trường và trạng thái database.
2. `docs/KE_HOACH_PORTFOLIO.md` — mục tiêu sản phẩm, người xem, luồng nội dung và nguyên tắc không bịa thành tích.
3. `docs/PORTFOLIO_BACKEND.md` — kiến trúc thực tế, schema, API, quyền truy cập và trạng thái Supabase.
4. `docs/TASK_ARTS_PROJECTS_API_SEED.md` — quy ước endpoint, media upload, draft/publish, lỗi, validation, cache và tiêu chí nghiệm thu.
5. `docs/DESIGN.md` — palette, typography, ảnh nội dung, alt text, responsive và reduced motion.
6. Mã nguồn được liệt kê tại mục [Sơ đồ code liên quan](#sơ-đồ-code-liên-quan).

Trong snapshot khảo sát không thấy `AGENTS.md` hoặc `GUIDELINES.md`; quy ước repo hiện nằm trong README và các task docs nêu trên. Kiểm tra lại khi bắt đầu, vì hướng dẫn mới ở root hoặc thư mục con luôn cần được đọc trước khi sửa.

Trước mọi chỉnh sửa, chạy `git status --short --branch`, đọc diff của mọi file đã thay đổi và giữ nguyên thay đổi chưa commit. Tại lần khảo sát tài liệu này, `src/features/portfolio/server/lanyard-card.ts` đang có thay đổi chưa commit; đây chỉ là snapshot, phải kiểm tra lại ở thời điểm bắt đầu và không hoàn tác thay đổi đó.

## Bối cảnh source và quyết định kiến trúc

### Roadmap và hệ thống đang chạy

`docs/KE_HOACH_PORTFOLIO.md` là kế hoạch sản phẩm ban đầu. Phần giải pháp kỹ thuật trong đó từng đề xuất Astro, nội dung tĩnh và chưa cần database. Source hiện tại đã phát triển theo hướng khác: Next.js App Router, React, TypeScript, PostgreSQL qua Supabase, API route, admin có đăng nhập và Supabase Storage private. Khi có khác biệt, dùng README, code hiện tại, `PORTFOLIO_BACKEND.md` và task artwork làm chuẩn triển khai; vẫn giữ mục tiêu sản phẩm và quy tắc nội dung trong roadmap. Không chuyển task này sang Astro, không tạo CMS hoặc backend thứ hai.

Portfolio là hệ thống một chủ sở hữu. Không có đăng ký tài khoản công khai, multi-tenant, thanh toán hay khoá học. Public chỉ nhận dữ liệu đã được xuất bản. Draft và archived chỉ xuất hiện trong admin.

### Luồng dữ liệu đang có

```text
Home / Server Components ──> server-only data repository ──> PostgreSQL
Public client/API ──────────> /api/v1/* ────────────────────> cùng repository
Admin UI ──────────────────> /api/admin/* ──> auth + validate ──> repository/PostgreSQL
Admin upload ──> upload intent ──> signed PUT tới bucket private ──> complete/verify
Public image ──> /api/v1/media/{assetId} ──> kiểm tra đang được nội dung public dùng
```

- `src/app/` chứa App Router pages và Route Handlers. `/` là Home; `/projects` và `/en/projects` là thư viện project; `/admin` dẫn đến đăng nhập; `/admin/dashboard`, `/admin/projects` và `/admin/project-groups` là khu vực quản trị.
- `src/features/portfolio/` chứa dữ liệu/copy/profile và các section của Home. `getPortfolioContent()` đọc PostgreSQL phía server rồi truyền dữ liệu xuống Server Components. Khi database chưa cấu hình hoặc query nội dung thất bại, một số phần Home dùng nội dung tĩnh dự phòng ở `content/site.ts`.
- `src/features/projects/` cho thấy mẫu đầy đủ hơn cho một feature dữ liệu: model, validators, repository public/admin, API, publish/unpublish/archive, gallery và revalidation.
- `src/lib/postgres.ts` cung cấp PostgreSQL pool dùng `DATABASE_URL` (Supabase Transaction Pooler), truy vấn có tham số và danh sách hàm RPC cho phép gọi. `src/lib/supabase-rest.ts` dùng khóa server để thao tác Storage; không dùng nó thay cho lớp truy vấn PostgreSQL.
- `src/lib/admin-api.ts` kiểm tra Origin cho thao tác ghi, xác thực phiên cho API và giới hạn body JSON. `src/lib/admin-auth.ts` xác thực `ADMIN_USER`/`ADMIN_PASSWORD` server-side, mã hóa cookie `HttpOnly` bằng `AUTH_SECRET` (AES-GCM, 8 giờ). Từng Route Handler phải tự gọi guard; bảo vệ page không thay thế bảo vệ API.
- `src/lib/api-response.ts` chuẩn hóa lỗi, field validation và `requestId`. Truy vấn phải tham số hóa; không nối input vào SQL hoặc cho client chọn tên bảng/cột.
- `src/features/admin/components/AdminResourceManager.tsx` là editor CRUD đơn giản cho các bảng có trường scalar. Quản lý projects, groups và lanyard dùng UI/route riêng vì có validation, media và lifecycle riêng.
- `GET /api/v1/content`, `/profile`, `/projects` và các endpoint khác trả DTO đã chọn; endpoint public không được trả draft hoặc trường nội bộ.

### Quyết định cho Certificate

- Tạo feature riêng `certificates`; không gộp chứng chỉ thành `projects`, `products`, `project_artwork_details`, `faqs` hoặc một chuỗi `description`.
- Dùng bảng riêng `portfolio_certificates` tham chiếu `media_assets`. Không sao chép file ảnh vào bucket mới, không tạo bucket public, không lưu binary trong PostgreSQL.
- Dùng ba loại admin `certificate`, `degree`, `award`. Label hiển thị tiếng Việt trong UI; giá trị API/DB ổn định bằng tiếng Anh.
- Giữ lifecycle `draft → published → archived`; server quản lý `published_at`. Public chỉ thấy `published` có `published_at`.
- Public UI là gallery ảnh. Không hiển thị issuer, ngày cấp, tên/title nội bộ, mã, nội dung OCR hoặc trang chi tiết. Không cần route chi tiết riêng cho mỗi certificate.
- Title/label là tên ngắn nội bộ để admin tìm mục; alt text của ảnh là metadata truy cập cần thiết, nhập qua luồng media hiện có. Không tự suy luận hoặc sinh dữ kiện cá nhân từ ảnh.
- Không có chứng chỉ mẫu hoặc ảnh thật được cung cấp trong source. Không seed dữ liệu giả và không dùng ảnh trong `docs/arts/` làm chứng chỉ. Gallery công khai rỗng cho tới khi chủ sở hữu tải ảnh và xuất bản.

## Quy tắc nghiệp vụ, dữ liệu và quyền riêng tư

1. Chỉ dùng ảnh chứng chỉ/bằng cấp/giấy khen thật mà chủ sở hữu có quyền chia sẻ. Không tạo chứng chỉ giả, không dùng AI để dựng ảnh chứng chỉ, không khẳng định cơ sở cấp/năm/thành tích chưa được xác nhận.
2. Chứng chỉ có thể chứa họ tên, mã sinh viên/số chứng chỉ, chữ ký, QR, địa chỉ hoặc dữ liệu cá nhân khác. Người quản trị phải xem ảnh trước khi upload và che/crop dữ liệu không muốn công khai bằng file đã xử lý phù hợp. Không tải bản nhạy cảm lên với ý định rằng “draft là đủ an toàn”; draft chỉ chặn public, vẫn lưu trong Storage private và admin xem được.
3. Không chấp nhận PDF, SVG hoặc URL ngoài trong task này. Tái sử dụng allowlist upload hiện tại: JPEG, PNG, WebP; giới hạn 15 MB và xác minh byte signature/dimensions ở server. Nếu muốn hỗ trợ thêm định dạng, đó là thay đổi riêng cần cập nhật đồng bộ validator, Storage và tests.
4. Trước publish, xác nhận ảnh thực sự thuộc portfolio, có thể công bố và alt text tiếng Việt mô tả trung thực ảnh. Không dùng alt để lặp thông tin nhạy cảm đã che khỏi ảnh.
5. `label` và `certificate_type` chỉ dùng nội bộ/admin. Public chỉ nhận ID cần cho render, image URL qua API, alt text, width và height. Không trả storage key, tên file gốc, checksum, admin username, upload intent, status, ngày publish, hoặc label nội bộ.
6. Không công khai media draft/archived. Ảnh chỉ được tải qua `/api/v1/media/{assetId}` sau khi server xác nhận có bản ghi certificate published tham chiếu asset đó. Giữ bucket `portfolio-private` private.
7. Một asset có thể được tham chiếu bởi nhiều mục nếu cần. Thay/xóa một bản ghi certificate không được xóa ngầm media có thể đang được nội dung khác dùng. Media chỉ xóa được khi không còn bất kỳ tham chiếu nào.
8. Hiển thị gallery theo thứ tự ổn định `sort_order ASC, id ASC`; không phụ thuộc thứ tự trả về mặc định của SQL.
9. Nếu không có certificate published, ẩn toàn bộ section trên Home, không render tiêu đề rỗng, placeholder giả hoặc dữ liệu demo.

## Mô hình database đề xuất

Tạo **một migration mới, forward-only** trong `db/migrations/`. Không sửa hoặc viết lại `001_portfolio.sql`, `002_project_groups.sql` hoặc migration đã áp dụng.

### Bảng `public.portfolio_certificates`

Các cột đề xuất:

| Cột | Quy tắc |
|---|---|
| `id UUID` | Primary key, mặc định `gen_random_uuid()` như schema hiện có. |
| `label VARCHAR(180)` | Bắt buộc, trim không rỗng; chỉ phục vụ admin. |
| `certificate_type TEXT` | Bắt buộc; `CHECK` chỉ nhận `certificate`, `degree`, `award`. |
| `image_asset_id UUID` | Bắt buộc; FK tới `public.media_assets(id) ON DELETE RESTRICT`; tạo index. |
| `sort_order INTEGER` | Bắt buộc, mặc định `0`, không âm; validation giới hạn `0..1_000_000`. |
| `status TEXT` | Bắt buộc, mặc định `draft`; `CHECK` nhận `draft`, `published`, `archived`. |
| `published_at TIMESTAMPTZ` | Chỉ server set/clear khi publish/unpublish/archive. |
| `created_at`, `updated_at TIMESTAMPTZ` | `NOT NULL DEFAULT now()`; update timestamp qua repository cùng mutation. |

Không thêm `issuer`, `issue_date`, trường bản dịch, file PDF, OCR text, người nhận, mã xác thực hay nội dung không có nhu cầu hiển thị/xác nhận. Nếu sau này có yêu cầu, review lại data contract và privacy trước khi mở rộng.

Migration phải:

- Dùng schema `public` rõ ràng ở các object cần thiết; đặt tên constraint/index theo quy ước dễ đọc.
- Bật RLS. Thu hồi quyền bảng khỏi `PUBLIC`, `anon`, `authenticated`; cấp quyền server-side phù hợp cho `service_role` theo convention migration hiện tại. Không tạo policy đọc public cho bảng certificate; public API đọc qua server code.
- Không thêm Storage policy/bucket mới, không cấp `anon`/`authenticated` quyền xem bảng hoặc `storage.objects`.
- Có index trên `image_asset_id` để kiểm tra/xóa media an toàn và partial index cho list public: `(sort_order, id) WHERE status='published' AND published_at IS NOT NULL`.
- Enforce invariant `status='published'` khi và chỉ khi `published_at IS NOT NULL` bằng CHECK; publish set `now()` server-side, unpublish/archive clear timestamp trong cùng mutation.
- Bọc DDL trong transaction nếu phù hợp với công cụ triển khai. Không có dữ liệu cũ cần backfill.
- Thêm `COMMENT ON TABLE`/cột nếu các migration mới trong repo đang dùng mô tả schema.

### Migration workflow và apply database

Yêu cầu của task là có file SQL trước, áp dụng và xác minh migration trên database trước khi viết API/UI.

1. Rà lại `db/migrations/`, `README.md`, `PORTFOLIO_BACKEND.md`, lịch sử migration remote và schema thực tế. Snapshot hiện tại ghi nhận 5 migration đã áp dụng, 22 bảng public bật RLS; hai migration nền `001`/`002` được apply thủ công, các migration tiếp theo có version trong lịch sử. Đây là thông tin tại `2026-11-02`, phải đối chiếu lại, không coi là trạng thái live chắc chắn.
2. `db/migrations/` là thư mục SQL đang được README và task artwork coi là nguồn chuẩn. Snapshot này không có `supabase/config.toml` và Supabase CLI không có trong `PATH`; hãy kiểm tra lại. Nếu CLI đã có, đọc `supabase --help` và `supabase migration new --help` trước khi dùng. Không để file mới vô tình nằm trong một migration root thứ hai dưới `supabase/migrations/`, không cài thêm tool hoặc đổi cấu trúc migration chỉ để vượt qua thiếu CLI.
3. Đặt tên migration mới theo workflow đang dùng trong repo và timestamp hiện tại, ví dụ `<timestamp>_portfolio_certificates.sql`; không tái dùng version. Nếu dùng CLI/MCP để tạo file hoặc apply, đối chiếu output với file SQL được commit trong `db/migrations/`.
4. SQL cần được rà trước khi apply: chỉ additive, constraint/FK/RLS/grants/index rõ, không drop/rename dữ liệu hiện tại, không thay đổi bucket.
5. Người dùng đã yêu cầu migration được chạy lên database trước khi code. Xác minh project Supabase đích và môi trường bằng metadata/history của connector/CLI, không in giá trị `.env`, không đoán từ tên project. Áp dụng đúng migration file bằng công cụ Supabase đã được cấu hình; không chạy `db reset`, không chạy `migration repair`, không dùng `db push` mù khi history hiện trạng chưa đồng nhất. Nếu không thể xác định duy nhất database đích hoặc lịch sử bị lệch, dừng thao tác DDL và ghi rõ blocker thay vì apply nhầm project.
6. Sau apply, truy vấn xác nhận bảng, cột, constraint, FK, index, RLS và quyền đúng như SQL; kiểm tra migration history ghi nhận version/tên file. Lưu bằng chứng kết quả an toàn, không ghi credentials. Khi test schema, dùng record tạm rồi rollback hoặc xóa riêng record đã tạo; không thêm chứng chỉ giả vào Production.
7. Chỉ sau xác minh database mới triển khai code. Nếu migration apply thành công nhưng code lỗi, bảng rỗng không ảnh hưởng nội dung cũ; không rollback bằng cách drop bảng ở Production. Sửa tiến bằng migration mới nếu schema đã được áp dụng.

Supabase references: [database migrations/deployment](https://supabase.com/docs/guides/deployment/database-migrations), [local CLI workflows](https://supabase.com/docs/guides/local-development/cli-workflows), [private Storage buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

## Hợp đồng API

Các API admin phải gọi `requireAdminApi()`/`requireAdminApiUser(request)` ở từng handler. Mọi mutation truyền `Request` vào guard để kiểm tra Origin. Tất cả request body đọc qua `readJsonBody`; chỉ nhận các key cho phép. Dùng `validationResponse()` cho lỗi theo field, `apiErrorResponse()` cho lỗi database/domain và `apiFailureResponse()` cho lỗi route. Response admin luôn `Cache-Control: no-store`.

### Public API

#### `GET /api/v1/certificates`

- Công khai, chỉ trả certificate có `status='published' AND published_at IS NOT NULL`.
- Trả HTTP `200` cùng `data: []` nếu gallery rỗng.
- Query theo bảng/repository server-side; sort ổn định theo `sort_order ASC, id ASC`.
- Response item tối thiểu:

```json
{
  "id": "<certificate-uuid>",
  "imageUrl": "/api/v1/media/<asset-uuid>",
  "altText": "Mô tả trung thực nội dung ảnh",
  "width": 1200,
  "height": 1697
}
```

- Không trả label, category, status, file gốc, storage key hay thông tin cấp phát. Không tạo detail endpoint vì giao diện chỉ là gallery ảnh.
- Dùng cache header tương thích với public API hiện có (`s-maxage=60`, `stale-while-revalidate=300`) hoặc ngắn hơn nếu yêu cầu thu hồi ảnh nhanh. Invalidate cache sau create/update/order/publish/unpublish/archive.

#### `GET /api/v1/media/{assetId}`

Mở rộng kiểm tra quyền hiện có để một asset được phục vụ nếu đang tham chiếu bởi ít nhất một certificate được xuất bản. Việc kiểm tra phải `EXISTS` theo `portfolio_certificates.image_asset_id`, `status`, và `published_at`; giữ nguyên các điều kiện project/gallery/lanyard.

Không cho draft/archived certificate làm media public. Nếu cùng asset được dùng trong một nội dung public khác, asset vẫn có thể trả về theo quan hệ public còn lại. Giữ allowlist MIME, giới hạn size, `nosniff`, ETag và cache policy hiện tại; không proxy `storage_key` trực tiếp ra client.

### Admin API

| Method | Route | Hành vi |
|---|---|---|
| `GET` | `/api/admin/certificates?status=&type=&limit=&cursor=` | Danh sách mọi trạng thái, gồm image preview URL admin; sort ổn định theo `updated_at DESC, id ASC`. Mặc định `limit=24`, giới hạn `1..100`, cursor theo `updated_at` + `id`; `status` và `type` là filter tùy chọn có whitelist. |
| `POST` | `/api/admin/certificates` | Tạo draft. Chỉ nhận `label`, `certificateType`, `imageAssetId`, `sortOrder`. Trả `201` cùng DTO admin. Không nhận `status`/`publishedAt` từ body. |
| `GET` | `/api/admin/certificates/{id}` | Lấy chi tiết theo UUID; trả `404` nếu không tìm thấy. Bao gồm metadata quản trị và image metadata/URL admin cần cho editor. |
| `PATCH` | `/api/admin/certificates/{id}` | Cập nhật trường cho phép và yêu cầu `expectedUpdatedAt` (hoặc ETag tương đương) chống stale write. Không cho sửa `id`, audit timestamps, `status`, `publishedAt`, `storage_key`. |
| `POST` | `/api/admin/certificates/{id}/publish` | Kiểm tra record, media đã complete, MIME allowlist và alt VI hợp lệ; server đặt status/time, invalidate public cache. |
| `POST` | `/api/admin/certificates/{id}/unpublish` | Chuyển `published → draft`, clear `published_at`; invalidate public list/Home. |
| `DELETE` | `/api/admin/certificates/{id}` | Theo mẫu project, archive mềm (`status='archived'`, `published_at=NULL`), không hard-delete media; trả `204` không body. |

Request validation:

- UUID phải kiểm tra bằng regex trước khi cast vào SQL.
- `label` trim, bắt buộc, tối đa 180 ký tự. `certificateType` whitelist đúng ba giá trị. `sortOrder` là integer `0..1_000_000`.
- `imageAssetId` phải là UUID có trong `media_assets` và đã được upload/complete; chỉ nhận ảnh `image/jpeg`, `image/png`, `image/webp`. Không nhận client truyền URL hoặc Storage key.
- PATCH là partial có merge rõ ràng; field bị bỏ qua phải giữ nguyên. So sánh `expectedUpdatedAt`; stale trả `409`.
- Cho phép đổi label/type/image/order trên mục published nếu asset mới đã complete và có alt hợp lệ; mutation phải atomically cập nhật relation rồi invalidate public list/Home. `status` vẫn chỉ đổi qua lifecycle endpoint.
- `POST publish` có thể publish draft hoặc archived sau khi kiểm tra đầy đủ; thao tác này là cách khôi phục archived trong phiên bản đầu. Không tạo endpoint restore riêng.
- Publish yêu cầu alt text tiếng Việt không rỗng (tối đa 300 ký tự theo media API) và metadata ảnh đầy đủ. Không tin `altText`, `status`, `publishedAt` từ body publish.
- Mutation nhiều bước phải transaction; update cùng một lần hoặc không cập nhật gì. Không trả success khi database/storage chưa hoàn tất.

### Lỗi cần có

| Trường hợp | HTTP / code dự kiến |
|---|---|
| Chưa đăng nhập | `401 UNAUTHENTICATED` |
| Gọi mutation sai Origin | `403 INVALID_ORIGIN` |
| UUID sai hoặc record không tồn tại | `404 NOT_FOUND` |
| JSON sai hoặc field ngoài allowlist | `400 INVALID_BODY` |
| Type/order/alt/asset không hợp lệ | `422 VALIDATION_ERROR`, có `fields` |
| `expectedUpdatedAt` cũ, asset đang được tham chiếu khi xóa | `409 CONFLICT` / `STALE_WRITE` / `MEDIA_IN_USE` |
| Publish thiếu ảnh/alt/metadata | `422 BUSINESS_RULE_VIOLATION` |
| Database chưa có schema hoặc chưa cấu hình | lỗi an toàn `503` qua `safeDatabaseError` |

Không trả raw SQL, stack trace, DB URL, secret hoặc signed upload token trong lỗi/log. Bổ sung map domain error vào helper dùng chung nếu cần; không tạo format lỗi certificate riêng.

## Media upload và vòng đời ảnh

Không tạo API upload certificate mới. Tái sử dụng:

1. Admin chọn file ảnh và nhập alt text tiếng Việt trước upload.
2. `POST /api/admin/media/uploads` tạo upload intent, ghi actor server-side, giới hạn 15 MB/MIME, signed URL hết hạn sau 15 phút.
3. Client upload bytes trực tiếp bằng `PUT` đến signed URL, `Content-Type` chính xác, `x-upsert: false`.
4. `POST /api/admin/media/uploads/complete` đọc lại object từ private Storage; server kiểm tra signature, byte size, dimensions, checksum rồi mới tạo `media_assets`.
5. Admin gắn `assetId` đã complete vào certificate record. Nếu create/save thất bại, không hiển thị success giả; asset không tham chiếu còn lại trong thư viện để admin dùng lại hoặc xóa an toàn.

Các cập nhật bắt buộc để relation mới được bảo vệ:

- Trong `src/app/api/v1/media/[assetId]/route.ts`, thêm kiểm tra certificate published vào phép xác định asset có được public dùng hay không.
- Trong `src/app/api/admin/media/[id]/route.ts` ở nhánh `DELETE`, thêm `EXISTS` mọi status của `portfolio_certificates` vào kiểm tra media đang dùng. FK `ON DELETE RESTRICT` là lớp bảo vệ thứ hai; FK violation phải được trả thành `409 MEDIA_IN_USE`, không để thành lỗi `502` khó hiểu.
- Khi archive certificate, image asset vẫn được giữ; chỉ xóa khỏi thư viện sau khi không còn certificate/project/profile/lanyard nào tham chiếu.
- Nếu đổi asset của certificate published, kiểm tra asset/alt trước khi lưu và invalidate gallery. Không tự sửa alt text dùng chung của media asset nếu asset đang được nội dung khác sử dụng.

## Public UI

- Tạo `CertificatesGallery`/`CertificatesSection` theo tổ chức feature hiện có, thêm type rõ ràng cho certificate; không nhét DTO database trực tiếp vào component.
- Thêm repository `getPublicCertificates()` dùng chung cho public API và Home để hai nơi không lệch logic. Route Handler chỉ parse query/đóng gói response; Server Components đọc repository trực tiếp, không gọi HTTP nội bộ.
- Nối dữ liệu vào `getPortfolioContent()` hoặc một data loader server-side tương đương. Khi DB chưa cấu hình/collection không có record published, trả mảng rỗng; không dùng dữ liệu mẫu. Public API khi database lỗi dùng error response, không giả lập thành công với mock.
- Đặt section trong Home theo nhịp nội dung hiện có (ví dụ sau Experience); section render khi có ít nhất một ảnh published. Không thêm trang `/certificates` riêng trừ khi sản phẩm yêu cầu sau.
- Hiển thị ảnh không crop mất nội dung văn bản trong chứng chỉ: `object-fit: contain`, khung nền trung tính, kích thước ổn định, `width`/`height`, `sizes`, lazy load dưới fold. Không dùng `cover` làm mất viền/chữ.
- Giao diện công khai chỉ hiển thị ảnh, heading section nếu cần và alt text cho screen reader. Không hiển thị title/type/issuer/date/mã, không thêm download link/PDF. Section gọn, responsive và theo palette `docs/DESIGN.md`; focus/reduced motion cần đúng nếu có tương tác.
- Nếu cần phóng to ảnh, chỉ thêm viewer accessible có nút/keyboard/escape/focus handling sau khi xác nhận cần thiết; không bắt buộc để nghiệm thu task ảnh tĩnh.

## Admin UI

- Dùng trang riêng `/admin/certificates` và console riêng (tương tự projects/groups) vì upload, media relation, lifecycle và stale-write không phù hợp với scalar `AdminResourceManager`.
- Bảo vệ page bằng `hasAdminSession()`/redirect `/admin/login`, `dynamic` và metadata `noindex/nofollow`. Mọi API vẫn tự xác thực; không dựa vào ẩn route.
- Thêm “Chứng chỉ & thành tích” vào admin navigation/topbar phù hợp với `AdminProjectPageFrame` hoặc tạo frame dùng chung nếu thay đổi đó nhỏ. Không refactor toàn bộ admin.
- Danh sách admin cần thumbnail, label, type, status, order và thời gian cập nhật; hỗ trợ chọn record, trạng thái rỗng/loading/error, retry.
- Editor gồm label nội bộ, loại chứng nhận, alt VI, chọn/tải một ảnh, preview đầy đủ không crop, thứ tự và trạng thái. Alt được lưu qua luồng upload/media hiện có.
- Tạo record dưới dạng draft; publish/unpublish/archive là nút riêng gọi endpoint lifecycle. Confirm khi archive. Với archived, nút `Khôi phục & xuất bản` gọi publish endpoint. Không cho đổi status từ form PATCH.
- Sau lỗi server, giữ file/form và field errors để sửa; success chỉ hiện sau response thành công. Sau save/publish/unpublish/archive reload DTO thật.
- Responsive desktop/mobile, focus-visible, label form và `aria-live`/`role=alert` cho message; giữ style và reduced-motion hiện có.
- Thêm các endpoint vào `AdminApiCatalog` để danh mục API không lạc hậu.

## Sơ đồ code liên quan

### Đọc trước / integration points

- `src/features/portfolio/data/portfolio.ts` — loader dữ liệu Home hiện tại.
- `src/features/portfolio/model.ts` — `PortfolioContent` và các type chung.
- `src/app/page.tsx` — thứ tự section Home.
- `src/features/projects/model.ts`, `src/features/projects/data/public-projects.ts`, `src/features/projects/data/admin-projects.ts` — DTO/repository/cursor làm mẫu.
- `src/features/projects/server/project-validation.ts`, `image-validation.ts`, `revalidate.ts` — validation ảnh/nội dung và cache invalidation làm mẫu.
- `src/lib/postgres.ts`, `admin-api.ts`, `admin-auth.ts`, `api-response.ts` — DB, auth và lỗi.
- `src/app/api/admin/media/uploads/route.ts`, `src/app/api/admin/media/uploads/complete/route.ts`, `src/app/api/admin/media/[id]/route.ts` — upload và quản lý ảnh.
- `src/app/api/v1/media/[assetId]/route.ts` — proxy public có kiểm soát quyền.
- `src/features/admin/components/AdminProjectsConsole.tsx`, `AdminProjectGroupsConsole.tsx`, `AdminProjectPageFrame.tsx` — admin chuyên biệt.
- `src/features/admin/components/AdminApiCatalog.tsx` và `src/features/admin/project-console.css` — registry và style.

### File dự kiến thêm/sửa

Thêm theo mức cần thiết, không bắt buộc giữ chính xác tên nếu đã có cấu trúc tương đương:

- `db/migrations/<timestamp>_portfolio_certificates.sql`
- `src/features/certificates/model.ts`
- `src/features/certificates/data/public-certificates.ts`
- `src/features/certificates/data/admin-certificates.ts`
- `src/features/certificates/server/certificate-validation.ts`
- `src/features/certificates/server/revalidate.ts`
- `src/features/certificates/components/CertificatesSection.tsx`
- `src/features/admin/components/AdminCertificatesConsole.tsx`
- `src/app/api/v1/certificates/route.ts`
- `src/app/api/admin/certificates/route.ts`
- `src/app/api/admin/certificates/[id]/route.ts`
- `src/app/api/admin/certificates/[id]/publish/route.ts`
- `src/app/api/admin/certificates/[id]/unpublish/route.ts`
- `src/app/admin/certificates/page.tsx`

Sửa có chủ đích:

- `src/features/portfolio/model.ts`, `src/features/portfolio/data/portfolio.ts`, `src/app/page.tsx` để nạp và render gallery.
- `src/app/api/v1/media/[assetId]/route.ts` để mở quyền public cho certificate đã publish.
- `src/app/api/admin/media/[id]/route.ts` để ngăn xóa asset đang được certificate tham chiếu.
- `src/features/admin/components/AdminProjectPageFrame.tsx`/navigation hoặc route admin tương đương.
- `src/features/admin/components/AdminApiCatalog.tsx`.
- `docs/PORTFOLIO_BACKEND.md`, `README.md` để cập nhật schema, endpoint, migration count/trạng thái sau khi đã xác minh apply.

Không sửa các file chỉ vì chúng xuất hiện trong danh sách. Không chỉnh nội dung dự án, seed artwork, lanyard, auth credentials, `.env` hoặc các phần visual ngoài chỗ cần gắn gallery.

## Thứ tự triển khai

1. **Rà source và trạng thái:** đọc tài liệu/mã nguồn ở trên; kiểm tra Git diff; xác nhận trạng thái bảng, RLS, lịch sử migration, bucket private và media API hiện tại. Chưa chạy DDL ở bước khảo sát.
2. **Chốt data/API contract:** thống nhất field tối thiểu, quyền riêng tư, alt text, status và response DTO theo tài liệu này. Không mở rộng metadata chưa có nhu cầu.
3. **Viết migration mới:** tạo file SQL forward-only trong thư mục migration canonical; không sửa migration cũ. Rà constraints, FK, index, RLS/grants.
4. **Apply và verify database:** vì người dùng yêu cầu run DB trước khi code, apply migration vào project đã xác minh. Kiểm tra kết quả schema và lịch sử migration trước khi tiếp tục; không ghi credential vào log.
5. **Tạo validator/repository/model:** query tham số hóa, DTO public/admin tách riêng, status không nhận từ client, PATCH chống stale write, publish server-side.
6. **Thêm Admin API:** guard session/origin, list/get/create/patch/archive và publish/unpublish; map lỗi/domain; response admin no-store.
7. **Nối relation media:** sửa public media eligibility và media DELETE `MEDIA_IN_USE`; giữ Storage private và dùng upload intent hiện có.
8. **Nối public API và Home:** cùng public repository phục vụ `/api/v1/certificates` và Server Component; public UI ảnh-only, ẩn section khi rỗng.
9. **Làm Admin UI:** thêm nav/page/console, upload ảnh, alt text, draft/publish/unpublish/archive, sort order, trạng thái lỗi/loading/empty và responsive.
10. **Kiểm tra:** chạy tests, typecheck, build; xác minh API và DB theo mục nghiệm thu; kiểm tra UI ở desktop/mobile và cả gallery rỗng.
11. **Cập nhật tài liệu/bàn giao:** cập nhật trạng thái trong README/backend docs chỉ sau khi database đã được xác minh; ghi đúng project/environment, migration version, routes, test results và giới hạn còn lại. Không khẳng định production đã thay đổi nếu chưa có bằng chứng.

## Kiểm tra bắt buộc

### Unit/validation

- Chấp nhận payload hợp lệ; trim label/alt; giữ field không gửi trong PATCH.
- Từ chối type ngoài whitelist, UUID sai, label rỗng/quá dài, sort order âm/không nguyên/quá giới hạn, `imageAssetId` rỗng, body có field lạ.
- Từ chối client tự gửi `status`, `publishedAt`, `id`, `created_at`, `updated_at`, `storage_key`.
- Stale `expectedUpdatedAt` trả conflict; record đã archived không được publish nếu quy tắc restore chưa được định nghĩa.
- Publish từ chối asset không tồn tại/chưa complete, MIME không hỗ trợ, alt VI rỗng hoặc asset không còn hợp lệ.

### API/security/database

- Admin GET/POST/PATCH/DELETE/publish/unpublish cần phiên; request ghi sai Origin bị từ chối.
- Public list không trả draft/archived, title nội bộ, storage key, original filename, upload intent hoặc admin metadata.
- Draft/archived image trả `404` qua public media endpoint khi không còn quan hệ public khác; published image tải được; project/lanyard public media hiện tại vẫn hoạt động.
- Media DELETE cho asset đang được certificate tham chiếu trả `409 MEDIA_IN_USE`; archive certificate không làm xóa ảnh.
- Publish set timestamp server-side; unpublish/archive clear timestamp; list sort ổn định; duplicate/stale/error không để record cập nhật dở dang.
- Migration tạo đúng constraint, FK, index và RLS/grants. Không có policy khiến `anon`/`authenticated` đọc bảng certificate hoặc object private.
- Xác minh upload intent → Storage PUT → complete → metadata asset → attach vào draft hoạt động bằng API thật, không dùng fixture làm dữ liệu production.
- Kiểm tra cache: public list/Home đổi sau create/update/order/publish/unpublish/archive; ảnh chỉ được phục vụ theo quan hệ public hiện hành và cache header được ghi rõ.

### UI/accessibility

- Admin có empty/loading/error/retry/success states; lỗi giữ form/file để thử lại; xác nhận archive; không lộ draft ở Home.
- Preview không crop nội dung certificate; alt text có ý nghĩa; keyboard/focus/label đầy đủ.
- Kiểm tra Home và admin ở 320, 375, 768, 1024, 1440 px; không tràn ngang hoặc layout shift lớn; reduced motion được tôn trọng.
- Kiểm tra Home khi database chưa cấu hình, API lỗi, gallery rỗng và có ảnh published.

### Lệnh dự án

Sau khi triển khai, chạy và báo kết quả thật:

```bash
pnpm test
pnpm typecheck
pnpm build
```

Không đánh dấu hoàn tất nếu API chỉ trả 200, UI dùng mock, migration chưa được xác minh, hoặc public media không bị giới hạn theo trạng thái publish. Nếu môi trường không cho chạy một lệnh, ghi chính xác lệnh, output/lý do và phần nào chưa được verify.

## Tiêu chí nghiệm thu

- [ ] Có migration mới trong `db/migrations/`; migration cũ không bị sửa; SQL tạo bảng certificate với constraints/FK/index/RLS/grants phù hợp.
- [ ] Migration được apply vào database đích đã xác minh trước khi bắt đầu sửa code; schema và migration history đã được kiểm chứng sau apply.
- [ ] Upload dùng flow media hiện hữu, Storage vẫn private, không có URL/key/secret Supabase trong client.
- [ ] API admin CRUD/lifecycle được auth + Origin guard + server validation; PATCH có stale-write protection; draft là mặc định.
- [ ] API public chỉ trả published items, data tối thiểu, thứ tự ổn định; không leak metadata quản trị.
- [ ] `/api/v1/media/{assetId}` chỉ phục vụ ảnh khi có quan hệ public hợp lệ, gồm certificate; API admin media chặn xóa asset còn được certificate dùng.
- [ ] Home hiển thị gallery ảnh certificate thật đã publish, không hiện title/type/issuer/date; section ẩn khi không có dữ liệu.
- [ ] `/admin/certificates` cho phép upload ảnh, alt text, gán loại, sắp xếp, preview, draft/publish/unpublish/archive; không có success giả hoặc mock.
- [ ] Privacy check, alt text, responsive, keyboard/focus và error/empty states đã được rà.
- [ ] `pnpm test`, `pnpm typecheck`, `pnpm build` đạt hoặc có ghi nhận rõ giới hạn môi trường.
- [ ] `README.md` và `PORTFOLIO_BACKEND.md` cập nhật số migration/bảng/routes theo trạng thái thực, không ghi quá điều đã xác minh.
- [ ] Bàn giao liệt kê files, schema, API, upload/public workflow, database target đã verify, commands/tests và việc còn lại.

## Ngoài phạm vi

- OCR, AI đọc chứng chỉ, tự tạo nội dung/alt text, xác minh chứng chỉ qua bên cấp.
- PDF/download, link xác minh, QR scanner, certificate detail page, tìm kiếm công khai, lọc public theo loại, bản dịch EN.
- Multi-user admin, roles, audit log mới, CRM, seed ảnh giả hoặc tự import từ `docs/arts/`.
- Thay bucket/media upload/auth hiện có, public bucket hoặc refactor toàn bộ dashboard.

Chỉ mở rộng ngoài phạm vi nếu owner đưa yêu cầu mới rõ ràng và schema/privacy/API được cập nhật trước khi code.
