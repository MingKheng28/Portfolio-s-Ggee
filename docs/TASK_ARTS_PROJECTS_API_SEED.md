# Task: Seed tranh vẽ và hoàn thiện API quản lý dự án/sản phẩm

## Mục tiêu

Hoàn thiện luồng dữ liệu cho portfolio để các artwork trong `docs/arts/` có thể được nhập thành bản nháp, xem trước, phân loại, chỉnh sửa, xuất bản và hiển thị trên website. Mỗi thao tác quản trị phải đi qua API có xác thực; trang công khai chỉ đọc dữ liệu đã xuất bản.

Đây là task triển khai end-to-end. Không dừng ở giao diện tĩnh, JSON giả, tài liệu API hoặc endpoint chỉ trả `200`. Phải nối được seed → database/storage → API → UI → trang public và chứng minh từng đường đi bằng kiểm tra tự động.

## Hiện trạng đã biết

- App dùng Next.js App Router, TypeScript, React và pnpm.
- `docs/arts/` chứa 16 file JPG nguồn. Đây là thư mục nguồn trong repository, không phải đường dẫn ảnh public.
- `db/migrations/001_portfolio.sql` tạo `projects`, `media_assets`, `project_media`, `skills`, `project_skills` và bật RLS.
- `db/migrations/002_project_groups.sql` thêm `project_groups`, `projects.group_id` và `projects.item_type` (`project` hoặc `product`).
- [PORTFOLIO_BACKEND.md](PORTFOLIO_BACKEND.md) ghi trạng thái schema, API và admin đã triển khai trên Supabase Production. Seed artwork hiện có 16 project nháp và 16 media riêng tư; chưa có nội dung public.
- Migration history của Supabase ngày 2026-11-02 ghi nhận `20261102112828_arts_catalog_and_seed_api`, `20261102115756_media_upload_rate_limit_index` và `20261102120134_lanyard_card_editor`. Hai migration nền `001_portfolio.sql` và `002_project_groups.sql` được áp dụng thủ công, không nằm trong history.
- `src/features/projects/data/public-projects.ts` đọc dự án công khai từ PostgreSQL qua các hàm SQL; `admin-projects.ts` xử lý danh sách quản trị.
- `/projects` và `/projects/[slug]` đã nối với public repository/API, có bộ lọc nhóm/loại, phân trang và chỉ hiển thị dự án đã xuất bản.

Trước khi sửa code, kiểm tra lại Git status, `README.md`, `docs/PORTFOLIO_BACKEND.md`, migrations, `Project` model và mọi thay đổi chưa commit. Giữ nguyên thay đổi có sẵn.

## Phạm vi

1. Rà soát và tạo manifest phân loại đầy đủ cho ảnh trong `docs/arts/`.
2. Tạo seed/import script an toàn, có dry-run, có thể chạy lặp mà không tạo bản ghi trùng.
3. Lưu file vào Supabase Storage, metadata vào `media_assets`, bản ghi vào `projects`, quan hệ gallery vào `project_media` và phân loại qua `project_groups`.
4. Bổ sung schema riêng cho thuộc tính tranh nếu cần; không nhồi metadata tranh vào chuỗi `description`.
5. Hoàn thiện public API và admin API cho danh sách nhóm, projects/products, chi tiết, media, publish/archive và sắp xếp.
6. Xây hoặc nối UI admin để mọi thao tác đọc/ghi đều gọi đúng API.
7. Nối `/projects` và `/projects/[slug]` với public repository/API, giữ đúng trạng thái xuất bản và thứ tự admin.
8. Bổ sung kiểm tra quyền, validation, lỗi chuẩn, pagination, logging không lộ bí mật và test cho từng API cùng luồng UI.

Không triển khai giỏ hàng, thanh toán, giá, tồn kho, giao hàng hoặc tài khoản khách hàng. `item_type = 'product'` ở task này chỉ biểu thị một artwork/sản phẩm trưng bày trong portfolio.

## Quy tắc dữ liệu và nội dung

- Mỗi file artwork hợp lệ trong `docs/arts/` phải có đúng một mục trong seed manifest. Mặc định một file tạo một bản ghi `product`; chỉ dùng `project` nếu có bằng chứng nội dung cho thấy đó là case study/quy trình dự án, không suy luận từ hình ảnh đơn lẻ.
- Nhóm tranh được biểu diễn bằng `project_groups`; không hard-code tên nhóm trong component UI. Trước khi phân nhóm, phải mở và xem từng ảnh. Ghi lại `sourceKey`, SHA-256, nhóm đề xuất, alt text và cảnh báo bản quyền trong manifest để người quản trị kiểm tra.
- Không suy đoán tác giả, khách hàng, chất liệu, kỹ thuật, kích thước thật, năm sáng tác, giá trị thương mại, kết quả hoặc quyền sử dụng. Giá trị chưa xác minh phải để `null`/trống và bản ghi phải ở trạng thái nháp.
- Tên file như `tải xuống.jpg` không đủ làm tên artwork. Dùng tiêu đề tạm rõ ràng như `Tác phẩm chưa đặt tên 01`; không biến tiêu đề tạm thành nội dung public.
- Mọi record seed ban đầu: `status = 'draft'`, `featured = false`, `published_at = null`. Không tự xuất bản artwork khi chưa được người quản trị xác nhận nội dung và quyền công bố.
- Lưu alt text riêng cho media. Với artwork có ý nghĩa, alt text mô tả điều nhìn thấy; không dùng tên file làm alt mặc định nếu không có ích.
- Giữ nguyên file trong `docs/arts/`; script chỉ đọc và upload bản sao. Không đổi tên/xóa ảnh nguồn.
- Kiểm tra nội dung file thật, không chỉ phần mở rộng: MIME, kích thước byte, pixel width/height, checksum. Từ chối file hỏng, MIME giả hoặc vượt giới hạn cấu hình.
- Seed phải idempotent: chạy lại cùng manifest không tạo thêm group, media hoặc project; không ghi đè trường nội dung đã được admin sửa. Thay đổi checksum phải được báo cáo là cần review, không âm thầm thay artwork đã dùng.

### Thuộc tính artwork

Schema hiện tại chưa có trường có cấu trúc cho chất liệu/kỹ thuật/kích thước vật lý. Nếu UI cần các thuộc tính này, tạo migration mới và bảng riêng, ví dụ `project_artwork_details`, liên kết 1–1 với `projects.id`. Các trường có thể gồm:

| Trường | Kiểu/điều kiện | Quy tắc |
|---|---|---|
| `medium` | text, nullable | Chất liệu chỉ ghi khi được xác minh. |
| `technique` | text, nullable | Kỹ thuật chỉ ghi khi có nguồn xác nhận. |
| `support` | text, nullable | Ví dụ giấy/vải/toan chỉ điền khi biết. |
| `width_cm`, `height_cm` | numeric dương, nullable | Kích thước vật lý; tuyệt đối không lấy pixel làm cm. |
| `series_name` | text, nullable | Tên bộ tranh nếu có. |
| `created_year` | smallint, nullable | Không suy ra từ ngày tải file. |
| `orientation` | enum/check, nullable | `portrait`, `landscape`, `square`; có thể tính từ pixel dimensions nhưng không bắt buộc lưu. |
| `rights_status` | check: `unverified`/`approved` | Seed mặc định `unverified`; publish bị chặn nếu chưa được admin xác nhận quyền công bố. |
| `rights_note` | text, nullable | Ghi nguồn/quyền sử dụng đã xác minh; không lưu giấy tờ nhạy cảm không cần thiết. |
| `rights_approved_by`, `rights_approved_by_label`, `rights_approved_at` | UUID/TEXT/TIMESTAMPTZ, nullable | Server tự ghi actor/time khi admin xác nhận; với đăng nhập `ADMIN_USER`, label là username cấu hình trên server và UUID Auth để trống. Client không tự truyền. |

`media_assets.width` và `media_assets.height` giữ kích thước pixel. Thuộc tính artwork để trống không được ngăn tạo bản nháp. Không thêm trường bán hàng trong task này.

### Nội dung song ngữ

Kế hoạch portfolio yêu cầu VI/EN nhưng schema hiện tại chưa có bảng dịch. Migration mới phải thêm mô hình dịch có cấu trúc:

- `project_translations(project_id, locale, title, subtitle, summary, description, challenge, approach, outcome, seo_title, seo_description)`; khóa chính `(project_id, locale)`, locale allowlist `vi`, `en`.
- `project_group_translations(group_id, locale, name, description)`; khóa chính `(group_id, locale)`.
- `media_asset_translations(asset_id, locale, alt_text)` và `project_media_translations(project_id, asset_id, locale, caption)` để alt/caption có thể được biên tập theo locale.
- Backfill nội dung legacy hiện có sang `vi`. Giữ cột cũ trong migration đầu để tương thích/rollback; chỉ bỏ sau migration riêng khi mọi repository/UI đã chuyển.
- Trong thời gian tương thích, ghi nội dung VI vào cả translation row và cột legacy `projects.title/subtitle/summary/...`, `project_groups.name/description` và `media_assets.alt_text` để không vi phạm `NOT NULL`/không làm luồng cũ đọc sai. Repository mới đọc bảng translations làm nguồn chính.
- Artwork seed chỉ tạo nội dung VI ở trạng thái draft. Không tự dịch EN. Locale chưa có bản dịch dùng fallback VI, đồng thời response báo rõ `contentLocale` và `fallbackUsed` để UI/SEO không giả vờ đã có bản dịch.

Nếu thêm seed provenance vào database, dùng migration mới với unique `source_key`/checksum để seed idempotent; không sửa lại migration đã chạy. Tạo migration bằng workflow Supabase CLI đang cài trong repo, kiểm tra `supabase --help` trước khi dùng lệnh. Không hard-code UUID được sinh ở Production.

## Nguồn seed

Seed phải duyệt file động trong `docs/arts/` theo allowlist định dạng ảnh, không viết danh sách chỉ bao gồm 2–3 ảnh đầu. Inventory hiện tại:

- `12313.jpg`
- `33333.jpg`
- `Seashore Paintings, Mountains Meet the Azure Sea, Heavy Texture Oil Pa.jpg`
- `tải xuống.jpg`
- `tải xuống (1).jpg`
- `tải xuống (2).jpg`
- `tải xuống (3).jpg`
- `tải xuống (4).jpg`
- `tải xuống (5).jpg`
- `tải xuống (6).jpg`
- `tải xuống (7).jpg`
- `tải xuống (8).jpg`
- `tải xuống (9).jpg`
- `tải xuống (10).jpg`
- `tải xuống (11).jpg`
- `tải xuống 333.jpg`

Inventory thay đổi theo thời gian; source of truth là file scan lúc chạy seed. So sánh scan với manifest và trả báo cáo các file mới, thiếu, trùng checksum, không đọc được hoặc chưa được phân loại.

### Seed command và môi trường

- Thêm lệnh `pnpm seed:arts`.
- Mặc định chạy dry-run: chỉ đọc, tạo preview/report, không ghi database hoặc Storage.
- Chỉ ghi khi truyền `--apply`; xác nhận target project/ref, số groups, số products, số uploads và trạng thái `draft` trước khi bắt đầu transaction/import.
- Seed Production bị chặn mặc định. Chỉ cho phép nếu có biến cho phép riêng và người chạy truyền cờ rõ ràng; không được chạy seed khi `next dev`, build, deploy hoặc migration tự động khởi động.
- Không đặt seed vào public API. Không cho browser gửi đường dẫn local `docs/arts/` lên server production.
- Upload/ghi theo transaction hoặc quy trình bù trừ có nhật ký; nếu upload thất bại giữa chừng, báo file/project còn thiếu và cho phép chạy lại an toàn.
- Kết quả gồm số `created`, `skipped`, `needs_review`, `failed`, sourceKey, slug, group slug và lỗi đã loại bỏ secret.
- Manifest chuẩn đặt tại `db/seeds/arts.manifest.json`, được validate bằng schema/type; mỗi source có `sourceKey`, `sha256`, `projectSlug`, `itemType`, `groupSlug`, VI title draft, alt text, artwork metadata và review flags.

## Cấu trúc dữ liệu và thứ tự

- Dùng `projects.item_type` hiện có cho `project`/`product`; không tạo bảng `products` thứ hai.
- Dùng `projects.group_id → project_groups.id` cho loại tranh/nhóm nội dung. Group có slug ổn định, tên hiển thị, mô tả, `sort_order` và `is_public`.
- Dùng `projects.cover_asset_id` làm cover; dùng `project_media` cho gallery theo `sort_order` và `caption`.
- Dùng `media_assets.alt_text`, MIME, bytes và kích thước pixel. `storage_key` không được trả ra client.
- Dùng `project_skills` nếu artwork có kỹ năng/công cụ liên quan; không tự sinh tag công nghệ cho tranh.
- Public order: `featured DESC`, `sort_order ASC`, `published_at DESC`, sau đó `id ASC` làm tie-break ổn định.
- Chỉ project `status = 'published'` và `published_at IS NOT NULL` được trả ở public API. Admin API mới được xem draft/archived.
- Group public chỉ hiển thị khi `is_public = true`; count chỉ đếm project/product đã xuất bản.

## Kiến trúc bảo mật bắt buộc

- Supabase được gọi từ server-side repository/Route Handler; không gọi database trực tiếp từ component browser.
- Dùng `ADMIN_USER` và `ADMIN_PASSWORD` ở server để xác thực phiên admin; kiểm tra phiên ở **mọi** admin Route Handler. Không coi URL `/admin` bị ẩn là bảo mật.
- Không nhận `role`, `status`, `published_at` hoặc `sort_order` đặc quyền từ body thông thường; xuất bản và archive đi qua action riêng.
- RLS tiếp tục bật, không mở quyền anon/authenticated để né lỗi. `DATABASE_URL` và `SUPABASE_SECRET_KEY` chỉ nằm ở server; không dùng tiền tố `NEXT_PUBLIC_`.
- Mỗi truy vấn admin yêu cầu phiên hợp lệ, validate payload/FK và kiểm tra quyền đối tượng theo ID để tránh IDOR.
- Storage dùng bucket private. Public API chỉ phục vụ media được gắn với project đã xuất bản qua `/api/v1/media/{assetId}`; draft asset không tải được khi chưa đăng nhập admin. Không trả `storage_key`/signed upload URL trong DTO public.
- Cấu hình same-origin, kiểm tra `Origin`/CSRF cho mutation dùng cookie, giới hạn body và rate limit đăng nhập/upload. Không log password, token, cookie, signed URL hoặc secret.
- PostgreSQL được truy cập bằng `pg` qua pooled `DATABASE_URL`; Supabase secret key chỉ dùng ở server cho Storage. Không import module server-only vào client component.

## Quy ước API

- Dùng Next.js Route Handlers tại `src/app/api/.../route.ts`; DTO và validation dùng chung ở `src/features/projects/api/` hoặc cấu trúc tương đương.
- JSON dùng camelCase. UUID/secret nội bộ không cần thiết không đưa ra public DTO.
- Thành công trả `{ "data": ... }`; list trả thêm `pagination`.
- Lỗi thống nhất:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu chưa hợp lệ.",
    "fields": { "title": ["Tiêu đề không được để trống."] },
    "requestId": "..."
  }
}
```

- Status code: `200` đọc/cập nhật, `201` tạo, `204` xóa/đóng action không có body, `400` query/body sai cấu trúc, `401` chưa đăng nhập, `403` không có quyền admin, `404` không tồn tại hoặc không public, `409` trùng slug/stale update/group còn được tham chiếu, `413` file quá lớn, `415` MIME không hỗ trợ, `422` dữ liệu nghiệp vụ không đủ điều kiện publish, `429` vượt giới hạn, `500` lỗi không dự kiến.
- Không trả raw SQL/database errors. Có `requestId` để đối chiếu log nội bộ.
- Public GET có cache/revalidation có chủ đích; mọi admin response dùng `Cache-Control: no-store`.
- Pagination cursor ổn định theo sort key cuối (`featured`, `sort_order`, `published_at`, `id`), giới hạn `limit` mặc định 12, tối đa 48. Không dùng offset lớn cho public list.

## Public API — website và người xem

### `GET /api/v1/project-groups`

Query: `locale=vi|en` (mặc định `vi`), `type=project|product` tùy chọn. Tên/mô tả group được localized; nếu thiếu EN, trả VI và `fallbackUsed=true`.

Trả groups `is_public = true`, có ít nhất một project đã xuất bản phù hợp, theo `sort_order ASC, id ASC`; kèm `publishedCount`. Không lộ group draft/ẩn và không tính draft.

```json
{
  "data": [
    { "slug": "landscape", "name": "Phong cảnh", "description": "", "publishedCount": 3 }
  ]
}
```

### `GET /api/v1/projects`

Query:

| Param | Quy tắc |
|---|---|
| `locale` | `vi` hoặc `en`, mặc định `vi`; fallback rule được nêu bên dưới. |
| `type` | `project` hoặc `product`; mặc định cả hai. |
| `group` | Group slug. Không nhận UUID làm filter public. |
| `q` | Tìm trong title, subtitle, summary, group name và artwork metadata đã publish; trim và giới hạn độ dài. |
| `featured` | `true`/`false`; giá trị khác là `400`. |
| `limit` | Default 12, min 1, max 48. |
| `cursor` | Opaque cursor do server phát. |

Response item phải có: `slug`, `title`, `subtitle`, `summary`, `itemType`, localized `group`, `year`, `featured`, `cover { url, alt, width, height }`, và `artwork` khi là product tranh. Response có `locale`, `contentLocale`, `fallbackUsed`. Không trả `description` nội bộ/metadata draft/storage key.

### `GET /api/v1/projects/{slug}`

- Chỉ tìm bản đã publish; draft/archived/missing đều trả cùng `404` để không dò được slug nội bộ.
- Hỗ trợ `?locale=vi|en`; DTO gồm thông tin public đã localized, `challenge/approach/outcome` cho project, `artwork` cho product, cover và `media[]` theo sort order với localized alt/caption, skills public, project/repository URL khi được phép.
- Nếu thiếu EN translation, trả VI fallback và `{ "locale": "en", "contentLocale": "vi", "fallbackUsed": true }`; không dịch tự động.
- Một product tranh trả `artwork.medium`, `technique`, `support`, `widthCm`, `heightCm`, `seriesName`, `createdYear`, `orientation`; trường chưa xác minh là `null`, không tự điền.

### `GET /api/v1/media/{assetId}`

- Chỉ stream/download asset nếu asset là cover/gallery media của ít nhất một project đã xuất bản.
- Draft hoặc asset không liên kết trả `404`; không trả `storage_key`.
- Kiểm tra MIME allowlist, `Content-Length`, ETag/conditional request; đặt cache header phù hợp với public asset đã publish.
- Nếu project bị unpublish/archive hoặc media bị gỡ, endpoint không tiếp tục phục vụ như tài sản public sau khi cache hết hạn.

## Admin API — đăng nhập và quản lý

### Session

| Method | Route | Tác dụng |
|---|---|---|
| `POST` | `/api/admin/auth/login` (`/sign-in` alias) | Kiểm tra `ADMIN_USER`/`ADMIN_PASSWORD`, tạo session cookie an toàn. Body chỉ nhận `username` và `password`. |
| `POST` | `/api/admin/auth/logout` (`/sign-out` alias) | Xóa cookie phiên hiện tại. |
| `GET` | `/api/admin/auth/me` | Trả trạng thái đăng nhập và role tối thiểu; không trả token. |

Không tạo tài khoản admin từ public UI. Cập nhật credential qua cấu hình server; cookie phiên AES-GCM được mã hóa bằng `AUTH_SECRET`, `HttpOnly`, `SameSite=Lax`, tự hết hạn sau 8 giờ và bị vô hiệu khi thay username/password. Không trả credential hoặc cookie token qua API. Audit lưu actor label do server lấy từ session; không nhận actor ID/time từ client.

### Project/product collection

#### `GET /api/admin/projects`

Admin only. Query `type`, `status`, `group`, `q`, `featured`, `limit`, `cursor`, `sort`.

Trả đủ bản draft/published/archived, cover thumbnail, type/group, trạng thái, `updatedAt`, và pagination. `sort` chỉ chấp nhận danh sách allowlist; không đưa raw column/order vào SQL.

#### `POST /api/admin/projects`

Body cho phép các trường có trong schema: `slug`, `translations { vi, en? }`, `clientName`, `role`, `year`, `projectUrl`, `repositoryUrl`, `coverAssetId`, `groupId`, `itemType`, `featured`, `sortOrder`, `skills[]`, `artwork`.

- Tạo mới luôn ở `draft`; không nhận `status`, `publishedAt`, `createdAt`, `updatedAt`.
- Validate slug regex/unique, độ dài, năm, URL HTTPS, `itemType`, tồn tại group/asset/skill và quyền sử dụng asset.
- Nếu `itemType = product`, tạo/cập nhật `project_artwork_details` cùng transaction khi body có `artwork`.
- Trùng slug trả `409`; field validation trả `422` với `fields`.
- Thành công `201` trả DTO admin đầy đủ, gồm `id`, status, `updatedAt`, media và artwork data.

#### `GET /api/admin/projects/{id}`

Trả toàn bộ bản ghi admin, kể cả draft/archived, media/gallery đầy đủ và metadata artwork. Không dùng slug thay ID cho thao tác admin.

#### `PATCH /api/admin/projects/{id}`

- Partial update các trường nội dung; không tự publish.
- Nhận `expectedUpdatedAt` hoặc `If-Match`; nếu dữ liệu đã được người khác sửa thì trả `409 STALE_WRITE` thay vì ghi đè.
- Thực hiện update project, group, skills và artwork trong transaction; kiểm tra FK/ownership, không để cập nhật một nửa.
- Không cho sửa `id`, audit timestamps hoặc trạng thái lifecycle qua PATCH chung.

#### `DELETE /api/admin/projects/{id}`

Archive theo `status = 'archived'`; không hard delete project, ảnh hoặc lịch sử. Lặp lại thao tác trả kết quả idempotent. Nếu cần xóa vĩnh viễn, đó là công cụ maintenance có xác nhận riêng ngoài UI thường.

### Trạng thái xuất bản

#### `POST /api/admin/projects/{id}/publish`

- `project`: cần title/slug/summary/group, role và các phần challenge/approach/outcome đã có nội dung được người quản trị xác nhận; cover/media nếu portfolio UI yêu cầu ảnh.
- `product`: cần title VI/slug/summary/group, ít nhất một ảnh có alt text và `rightsStatus = approved`. Artwork medium/dimensions có thể null nếu chưa xác minh.
- Từ chối media chưa upload xong hoặc asset không hợp lệ.
- Server tự set `status='published'`, `published_at=now()`; client không tự đặt timestamp.
- Response `200` trả trạng thái mới. Thiếu điều kiện trả `422` theo trường.

#### `POST /api/admin/projects/{id}/unpublish`

Chuyển về `draft`, đặt `published_at = null`, làm mất hiệu lực khỏi public list/detail/media sau cache invalidation. Không xóa nội dung.

#### `POST /api/admin/projects/{id}/rights-approval`

Body nhận `status: "approved" | "unverified"` và `note` tùy chọn. Chỉ admin được gọi; server ghi `rights_approved_by_label`/`rights_approved_at` từ session và UUID Auth nếu có. Với đăng nhập env, `rights_approved_by` để `NULL`, label là `ADMIN_USER`. Không nhận actor ID/time từ client. Không cho chuyển artwork đang public sang `unverified` nếu chưa unpublish hoặc archive trước.

### Group API

| Method | Route | Tác dụng |
|---|---|---|
| `GET` | `/api/admin/project-groups` | Tất cả group kể cả `isPublic=false`, kèm counts theo draft/published/archived và translations. |
| `POST` | `/api/admin/project-groups` | Tạo group; slug unique, VI name bắt buộc, EN tùy chọn. |
| `GET` | `/api/admin/project-groups/{id}` | Chi tiết group và tham chiếu project. |
| `PATCH` | `/api/admin/project-groups/{id}` | Sửa translations/isPublic/sortOrder, hỗ trợ stale-write. |
| `DELETE` | `/api/admin/project-groups/{id}` | Nếu đang được project tham chiếu trả `409 GROUP_IN_USE`; yêu cầu reassign trước, không tự làm mất phân loại. |

Public group là `GET /api/v1/project-groups` ở trên.

### Media API

| Method | Route | Tác dụng |
|---|---|---|
| `POST` | `/api/admin/media/uploads` | Tạo upload intent ngắn hạn cho bucket private. Body: `fileName`, `mimeType`, `byteSize`, `altText`. |
| `POST` | `/api/admin/media/uploads/complete` | Xác minh object đã upload, signature/MIME/size/dimensions; tạo `media_assets`. Idempotent theo upload token. |
| `GET` | `/api/admin/media/{id}` | Stream asset private cho phiên admin; kiểm tra MIME/size allowlist, không cache công khai. |
| `PATCH` | `/api/admin/media/{id}` | Cập nhật `translations.vi/en.altText`; VI bắt buộc, EN có thể gửi `null` để xóa. Revalidate các project đang tham chiếu. |
| `DELETE` | `/api/admin/media/{id}` | Chỉ xóa metadata/object khi không còn cover/gallery reference; nếu đang dùng trả `409 MEDIA_IN_USE`. |
| `PUT` | `/api/admin/projects/{id}/media` | Thay danh sách gallery atomically; mỗi item có `assetId`, `caption`, `sortOrder`; cover phải tham chiếu asset trong danh sách hoặc được chỉ định rõ. |

Giới hạn ảnh mặc định tối đa 15 MB/file, JPEG/PNG/WebP; cấu hình central để admin UI hiển thị đúng. Nếu cần thêm định dạng, cập nhật đồng thời allowlist, validator, Storage và test.

### Ví dụ tạo product tranh

```http
POST /api/admin/projects
Content-Type: application/json
```

```json
{
  "slug": "tac-pham-chua-dat-ten-01",
  "translations": {
    "vi": {
      "title": "Tác phẩm chưa đặt tên 01",
      "summary": "Bản nháp artwork cần được biên tập trước khi công khai."
    },
    "en": null
  },
  "itemType": "product",
  "groupId": "<group-uuid>",
  "coverAssetId": "<media-uuid>",
  "featured": false,
  "sortOrder": 0,
  "artwork": {
    "medium": null,
    "technique": null,
    "support": null,
    "widthCm": null,
    "heightCm": null,
    "seriesName": null,
    "createdYear": null,
    "orientation": "landscape"
  }
}
```

Response chỉ trả `status: "draft"`; không tự publish nội dung seed. Không có bản dịch EN thì public EN fallback về VI và đánh dấu trạng thái fallback.

## UI phải gọi API

### Public UI

- `/projects` và route EN theo sitemap lấy danh sách/group counts qua public server repository dùng chung với `/api/v1`, không đọc static `site.projects` sau khi data migration hoàn thành.
- Hoàn thiện `/projects`, `/projects/[slug]`, `/en/projects`, `/en/projects/[slug]` theo sitemap; tạo route EN nếu chưa có. Khi route EN fallback VI, `lang`/metadata phải phản ánh `contentLocale` và UI hiển thị dấu hiệu fallback phù hợp.
- Bộ lọc `project/product`, group, search và pagination phản ánh query server. Không tải draft rồi ẩn ở browser.
- `/projects/[slug]` gọi public detail repository/API; 404 cho mọi slug chưa public.
- Ảnh gọi `/api/v1/media/{assetId}` hoặc URL public DTO đã ký; không ghép URL từ `storage_key`.

### Admin UI tối thiểu

- `/admin/login`: đăng nhập/đăng xuất và trạng thái session.
- `/admin/projects`: danh sách, tìm kiếm, lọc type/status/group, đổi thứ tự, xem trạng thái; mỗi thao tác gọi endpoint tương ứng.
- `/admin/projects/new?type=product`: tạo product/project bằng `POST /api/admin/projects`.
- `/admin/projects/{id}`: sửa nội dung VI/EN theo tab; quản lý artwork details, cover/gallery, alt/caption theo locale, thứ tự và group bằng APIs tương ứng.
- Nút xuất bản/gỡ xuất bản gọi endpoint riêng; không sửa status từ form PATCH chung.
- Artwork có bước xác nhận quyền công bố riêng; UI hiển thị trạng thái người xác nhận/thời điểm và không cho publish trước khi được duyệt.
- Archive gọi `DELETE`, có confirm UI và thông báo rõ rằng dữ liệu được lưu trữ.
- `/admin/project-groups`: tạo/sửa/sắp xếp nhóm; không xóa group đang có nội dung.
- Seed chạy qua CLI tại môi trường dev/staging; không đọc filesystem server qua endpoint web.
- Mọi list/form có loading, empty, validation, server error và retry state. Khi API lỗi, giữ dữ liệu người dùng nhập và không hiển thị success giả.
- Không dùng dữ liệu mock trong production UI. Dùng fixtures chỉ trong test.

| Thao tác UI | API bắt buộc |
|---|---|
| Tải danh sách admin | `GET /api/admin/projects` |
| Tạo project/product | `POST /api/admin/projects` |
| Mở form sửa | `GET /api/admin/projects/{id}` |
| Lưu form sửa | `PATCH /api/admin/projects/{id}` |
| Archive | `DELETE /api/admin/projects/{id}` |
| Publish/unpublish | `POST .../{id}/publish`, `POST .../{id}/unpublish` |
| Xác nhận quyền dùng ảnh | `POST /api/admin/projects/{id}/rights-approval` |
| Tải groups | `GET /api/admin/project-groups` |
| Upload ảnh | `POST /api/admin/media/uploads`, upload qua signed intent, rồi `POST .../complete` |
| Sắp xếp gallery | `PUT /api/admin/projects/{id}/media` |
| Public list/detail/groups | `/api/v1/projects`, `/api/v1/projects/{slug}`, `/api/v1/project-groups` |

## Tổ chức code dự kiến

- `src/app/api/v1/projects/route.ts`
- `src/app/api/v1/projects/[slug]/route.ts`
- `src/app/api/v1/project-groups/route.ts`
- `src/app/api/v1/media/[assetId]/route.ts`
- `src/app/api/admin/auth/*/route.ts`
- `src/app/api/admin/projects/route.ts`
- `src/app/api/admin/projects/[id]/route.ts`
- `src/app/api/admin/projects/[id]/publish/route.ts`
- `src/app/api/admin/projects/[id]/unpublish/route.ts`
- `src/app/api/admin/projects/[id]/rights-approval/route.ts`
- `src/app/api/admin/projects/[id]/media/route.ts`
- `src/app/api/admin/project-groups/route.ts` và `[id]/route.ts`
- `src/app/api/admin/media/uploads/route.ts`, `complete/route.ts`, `[id]/route.ts`
- server-only Supabase clients, repositories, validators và DTOs trong `src/lib/` hoặc `src/features/projects/`.
- `scripts/seed-arts.ts` và manifest có schema/type rõ ràng.
- `db/seeds/arts.manifest.json` — inventory đã review, mỗi ảnh có một `sourceKey` ổn định.
- migration mới trong `db/migrations/` nếu cần artwork details, seed provenance hoặc Storage policy.

Không bắt buộc giữ nguyên đúng đường dẫn gợi ý nếu repo đã có cấu trúc tương đương; các route và hành vi API phải được giữ nguyên hoặc được ghi rõ mapping.

## Trạng thái triển khai

- Manifest inventory đủ 16 file JPG; đã xem ảnh và phân loại theo nội dung; mỗi ảnh được tạo thành một `product` draft. Chất liệu/kích thước/năm chưa rõ để null. Seed Production: lần đầu `created=16`, `needs_review=16`, `failed=0`; chạy lại `created=0`, `skipped=16`, `failed=0`.
- Supabase Production được đối chiếu trực tiếp: 16 product draft, 16 quyền chưa xác minh, 16 nguồn seed, 16 media asset, 16 tham chiếu gallery, 16 object private, 0 project public. Có ảnh nguồn mang dấu nhận diện bên thứ ba; không được xuất bản trước khi quyền công bố được xác nhận.
- Migration history ghi nhận ba migration nghệ thuật (`20261102112828`, `20261102115756`, `20261102120134`); hai migration nền được áp dụng thủ công. Schema có 22 bảng public và cả 22 đều bật RLS. Bucket `portfolio-private` private, giới hạn 15 MB, allowlist JPEG/PNG/WebP.
- Smoke test localhost: public list/groups trả `200` với 0 mục/nhóm; draft detail và draft media đều trả `404`. Admin login trả `200`; danh sách admin trả đủ 16 draft, group API trả 4 nhóm, media admin trả `200 image/jpeg`; không có dữ liệu nháp được lộ qua public API.
- `pnpm typecheck`, `pnpm test` (6 tests), `pnpm build`, seed dry-run và apply đã qua; test/build được chạy lại ở lượt hoàn tất này. Authenticated CRUD, upload, rights approval, publish/unpublish/archive chưa được kiểm thử end-to-end qua session admin. Trang `/projects` đã kiểm tra trực quan desktop; CSS có breakpoint tablet/mobile và reduced-motion, nhưng lượt chụp mobile bị browser automation timeout nên chưa được xác nhận trực quan.

## Tiêu chí nghiệm thu

- [x] Scan tìm đủ mọi JPG trong `docs/arts/`; manifest có một dòng cho từng file, checksum và trạng thái phân loại.
- [x] Phân loại đã xem ảnh; trường không rõ để null; mọi seed là product draft, không có nội dung/claims tự bịa.
- [x] `pnpm seed:arts` dry-run không ghi dữ liệu; apply Production có xác nhận rõ; chạy lặp không tạo duplicate và không ghi đè nội dung admin.
- [x] Storage private; draft media không public.
- [ ] Upload MIME, dung lượng thực, kích thước và giới hạn tốc độ được kiểm tra end-to-end.
- [x] Migrations mới forward-only, tương thích dữ liệu cũ; migrations 001/002 không bị viết lại.
- [ ] CRUD/list/detail/media/groups/publish/archive hoạt động theo endpoint contract trên, gồm lỗi và pagination.
- [ ] Mọi admin API trả `401` khi chưa đăng nhập và `403` khi không phải admin; thử ID khác không đọc/ghi được khi thiếu quyền.
- [x] Public API không trả draft/archived, storage key, metadata quản trị hoặc secret; draft slug/media trả `404`.
- [ ] Item `product` trả artwork metadata; item `project` trả case study; `project` không bắt buộc có artwork details.
- [ ] UI `/projects` filter/search gọi đúng data source, không tải draft; case detail, group count và media order đúng.
- [ ] Admin UI CRUD, media upload/reorder, group, publish, unpublish và archive đều dùng endpoint thật, có loading/error/success state.
- [ ] Cache public được invalidation sau publish/unpublish/archive/media change; admin không bị cache.
- [ ] Thêm unit/integration tests cho validation, auth, draft isolation, seed idempotency, duplicate slug, stale update, media-in-use và các route chính.
- [x] `pnpm typecheck`, `pnpm test` (6/6) và `pnpm build` thành công; build dùng distDir riêng để không ghi đè output dev đang chạy.
- [ ] Kiểm tra trực quan desktop/mobile, bàn phím, focus, alt text và trạng thái rỗng/dữ liệu thật.

## Thứ tự triển khai

1. Kiểm tra Git status, schema thực tế và Supabase project/migration history; không seed hoặc chạy migration production trong bước khảo sát.
2. Chốt taxonomy sau khi xem từng ảnh; tạo manifest đầy đủ và review nguồn/quyền dùng.
3. Chốt migration artwork metadata/seed provenance và Storage policy; tạo migration mới, chạy local/staging trước.
4. Thêm server-only Supabase clients, Auth/admin guard, repositories, DTOs và validators.
5. Viết public/admin APIs, test auth/status/error/cursor/media.
6. Viết seed dry-run trước; review báo cáo; chạy apply trên staging, kiểm tra idempotency và project/media references.
7. Nối public pages và admin UI từng thao tác vào API, không để mock data hoặc client-side database access.
8. Chạy test/typecheck/build, rà security/cache/accessibility, rồi mới đề xuất chạy migration/seed Production.

## Điều kiện trước Production

- Có tài khoản admin được cấp quyền qua cơ chế server-controlled; không có sign-up admin công khai.
- Có xác nhận ảnh được phép công bố và nội dung/title/group đã biên tập.
- Migration đã chạy và được đối chiếu với migration history; không giả định file SQL đã chạy nếu chưa xác minh.
- Seed production chạy `dry-run` trước, nêu số insert/update/skip và danh sách assets; chỉ apply sau khi người sở hữu duyệt preview cụ thể.
- Có backup/restore plan, log kết quả seed và hướng dẫn rollback an toàn cho media/data.
