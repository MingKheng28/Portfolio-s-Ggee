"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from "react";

type Row = Record<string, unknown>;
type ResourceKey = "profile" | "settings" | "projects" | "project-groups" | "skills" | "services" | "process-steps" | "experiences" | "social-links" | "faqs" | "messages" | "media";
type FieldType = "text" | "email" | "url" | "textarea" | "number" | "date" | "checkbox" | "project-status" | "message-status";

const editableFields: Record<ResourceKey, string[]> = {
  profile: ["full_name", "display_name", "headline", "intro", "biography", "email", "location", "availability", "seo_title", "seo_description"],
  settings: ["hero_eyebrow", "hero_title", "hero_emphasis", "work_intro", "services_intro", "contact_intro"],
  projects: ["slug", "title", "subtitle", "summary", "description", "challenge", "approach", "outcome", "client_name", "role", "year", "project_url", "repository_url", "cover_asset_id", "seo_title", "seo_description", "status", "featured", "sort_order", "group_id", "item_type"],
  "project-groups": ["slug", "name", "description", "sort_order", "is_public"],
  skills: ["name", "category", "sort_order", "is_public"],
  services: ["title", "description", "sort_order", "is_public"],
  "process-steps": ["title", "detail", "sort_order", "is_public"],
  experiences: ["organization", "role", "description", "started_on", "ended_on", "sort_order", "is_public"],
  "social-links": ["label", "url", "sort_order", "is_public"],
  faqs: ["question", "answer", "sort_order", "is_public"],
  messages: ["status"],
  media: []
};

const createDefaults: Partial<Record<ResourceKey, Row>> = {
  profile: { full_name: "", display_name: "", headline: "", intro: "", biography: "", email: "", location: "", availability: "", seo_title: "", seo_description: "" },
  settings: { hero_eyebrow: "", hero_title: "", hero_emphasis: "", work_intro: "", services_intro: "", contact_intro: "" },
  projects: { slug: "", title: "", summary: "", status: "draft", featured: false, sort_order: 0, item_type: "project" },
  "project-groups": { slug: "", name: "", description: "", sort_order: 0, is_public: true },
  skills: { name: "", category: "", sort_order: 0, is_public: true },
  services: { title: "", description: "", sort_order: 0, is_public: true },
  "process-steps": { title: "", detail: "", sort_order: 0, is_public: true },
  experiences: { organization: "", role: "", description: "", started_on: "", ended_on: null, sort_order: 0, is_public: true },
  "social-links": { label: "", url: "https://", sort_order: 0, is_public: true },
  faqs: { question: "", answer: "", sort_order: 0, is_public: true },
  messages: { status: "new", read_at: null, replied_at: null }
};

const titles: Partial<Record<ResourceKey, string[]>> = {
  profile: ["display_name", "full_name"], settings: ["hero_title"], projects: ["title"], "project-groups": ["name"],
  skills: ["name"], services: ["title"], "process-steps": ["title"], experiences: ["organization", "role"],
  "social-links": ["label"], faqs: ["question"], messages: ["subject", "sender_name"], media: ["storage_key"]
};

const resourceLabels: Record<ResourceKey, string> = {
  profile: "Hồ sơ cá nhân", settings: "Nội dung đầu trang", projects: "Dự án", "project-groups": "Nhóm dự án",
  skills: "Kỹ năng", services: "Dịch vụ", "process-steps": "Quy trình", experiences: "Kinh nghiệm",
  "social-links": "Liên kết mạng xã hội", faqs: "Câu hỏi thường gặp", messages: "Tin nhắn liên hệ", media: "Tệp media"
};

const fieldLabels: Record<string, string> = {
  full_name: "Họ tên đầy đủ", display_name: "Tên hiển thị", headline: "Tiêu đề cá nhân", intro: "Giới thiệu ngắn",
  biography: "Giới thiệu chi tiết", email: "Email liên hệ", location: "Địa điểm", availability: "Trạng thái nhận dự án",
  seo_title: "Tiêu đề tìm kiếm", seo_description: "Mô tả tìm kiếm", hero_eyebrow: "Nhãn đầu trang", hero_title: "Tiêu đề chính",
  hero_emphasis: "Dòng nhấn mạnh", work_intro: "Giới thiệu dự án", services_intro: "Giới thiệu dịch vụ", contact_intro: "Lời mời liên hệ",
  slug: "Đường dẫn", title: "Tiêu đề", subtitle: "Tiêu đề phụ", summary: "Tóm tắt", description: "Mô tả",
  challenge: "Thách thức", approach: "Cách tiếp cận", outcome: "Kết quả", client_name: "Khách hàng",
  role: "Vai trò", year: "Năm", project_url: "Liên kết dự án", repository_url: "Kho mã nguồn", cover_asset_id: "ID ảnh bìa",
  status: "Trạng thái", featured: "Dự án nổi bật", sort_order: "Thứ tự hiển thị", group_id: "Nhóm dự án", item_type: "Loại nội dung",
  name: "Tên", category: "Danh mục", detail: "Chi tiết", organization: "Tổ chức", started_on: "Ngày bắt đầu",
  ended_on: "Ngày kết thúc", label: "Tên liên kết", url: "Địa chỉ liên kết", question: "Câu hỏi", answer: "Trả lời",
  is_public: "Hiển thị trên trang", read_at: "Đã đọc lúc", replied_at: "Đã phản hồi lúc"
};

const textareaFields = new Set(["intro", "biography", "seo_description", "work_intro", "services_intro", "contact_intro", "summary", "description", "challenge", "approach", "outcome", "detail", "answer"]);
const dateFields = new Set(["started_on", "ended_on"]);
const numberFields = new Set(["sort_order", "year"]);
const booleanFields = new Set(["featured", "is_public"]);
const requiredFields: Partial<Record<ResourceKey, string[]>> = {
  profile: ["full_name", "display_name", "email"],
  projects: ["slug", "title"],
  "project-groups": ["slug", "name"],
  skills: ["name"],
  services: ["title"],
  "process-steps": ["title"],
  experiences: ["organization", "role", "started_on"],
  "social-links": ["label", "url"],
  faqs: ["question", "answer"]
};

function fieldType(resource: ResourceKey, field: string): FieldType {
  if (booleanFields.has(field)) return "checkbox";
  if (numberFields.has(field)) return "number";
  if (dateFields.has(field)) return "date";
  if (textareaFields.has(field)) return "textarea";
  if (field === "email") return "email";
  if (["url", "project_url", "repository_url"].includes(field)) return "url";
  if (resource === "messages" && field === "status") return "message-status";
  if (resource === "projects" && field === "status") return "project-status";
  return "text";
}

function editableDraft(resource: ResourceKey, row: Row, projectGroupsEnabled: boolean, fields: readonly string[]) {
  const editable = fields.filter((field) => projectGroupsEnabled || !["group_id", "item_type"].includes(field));
  return Object.fromEntries(editable.map((field) => [field, booleanFields.has(field) ? row[field] === true : dateFields.has(field) && row[field] == null ? null : row[field] ?? ""]));
}

function newDraft(resource: ResourceKey, projectGroupsEnabled: boolean) {
  const defaults = { ...(createDefaults[resource] ?? {}) };
  if (resource === "projects" && projectGroupsEnabled) defaults.item_type = "project";
  return defaults;
}

function rowLabel(resource: ResourceKey, row: Row, index: number) {
  const value = (titles[resource] ?? []).map((field) => row[field]).find((field) => typeof field === "string" && field.trim());
  return typeof value === "string" ? value : `${resourceLabels[resource]} ${index + 1}`;
}

export function AdminResourceManager({ resource, fields: fieldFilter, title, description }: { resource: ResourceKey; fields?: readonly string[]; title?: string; description?: string }) {
  const visibleFields = useMemo(
    () => (fieldFilter ? editableFields[resource].filter((field) => fieldFilter.includes(field)) : editableFields[resource]),
    [resource, fieldFilter]
  );
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [draft, setDraft] = useState<Row>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [projectGroupsEnabled, setProjectGroupsEnabled] = useState(false);
  const readOnly = resource === "media";
  const singleton = resource === "profile" || resource === "settings";
  const canCreate = !readOnly && resource !== "messages" && (!singleton || rows.length === 0);
  const canDelete = (!readOnly && !singleton && resource !== "messages") || (resource === "media" && Boolean(selected?.id));
  const resourceUrl = `/api/admin/${resource}`;

  const load = useCallback(async (preferredId?: unknown) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(resourceUrl, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "Không tải được dữ liệu.");
      const nextProjectGroupsEnabled = payload.features?.projectGroups === true;
      setProjectGroupsEnabled(nextProjectGroupsEnabled);
      const result: Row[] = Array.isArray(payload.data) ? payload.data : payload.data ? [payload.data] : [];
      setRows(result);

      const nextSelected = preferredId
        ? result.find((row) => row.id === preferredId) ?? result[0] ?? null
        : result[0] ?? null;
      setSelected(nextSelected);
      setIsNew(false);
      setDraft(nextSelected ? editableDraft(resource, nextSelected, nextProjectGroupsEnabled, visibleFields) : newDraft(resource, nextProjectGroupsEnabled));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu.");
      setRows([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  }, [resource, resourceUrl, visibleFields]);

  useEffect(() => { void load(); }, [load]);

  const orderedRows = useMemo(() => rows, [rows]);

  function choose(row: Row) {
    setSelected(row);
    setIsNew(false);
    setNotice("");
    setDraft(editableDraft(resource, row, projectGroupsEnabled, visibleFields));
  }

  function startNew() {
    setSelected(null);
    setIsNew(true);
    setNotice("");
    setError("");
    setDraft(newDraft(resource, projectGroupsEnabled));
  }

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    const missing = (isNew ? (requiredFields[resource] ?? []).filter((field) => visibleFields.includes(field)) : []).find((field) => {
      const value = draft[field];
      return value === undefined || value === null || value === "";
    });
    if (missing) {
      setError(`Hãy nhập ${fieldLabels[missing] ?? missing} trước khi lưu.`);
      setSaving(false);
      return;
    }
    const target = singleton ? resourceUrl : selected?.id ? `${resourceUrl}/${encodeURIComponent(String(selected.id))}` : resourceUrl;
    const method = isNew ? "POST" : "PATCH";

    try {
      const response = await fetch(target, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft)
      });
      const payload = response.status === 204 ? {} : await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "Không lưu được dữ liệu.");
      setNotice(isNew ? "Đã tạo mục mới." : "Đã lưu thay đổi.");
      await load(payload.data?.id ?? selected?.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không lưu được dữ liệu.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!selected?.id || !window.confirm("Xóa mục này khỏi database? Thao tác này không thể hoàn tác.")) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${resourceUrl}/${encodeURIComponent(String(selected.id))}`, { method: "DELETE" });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error?.message ?? "Không xóa được mục này.");
      }
      setNotice("Đã xóa mục.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không xóa được mục này.");
    }
  }

  async function publish() {
    if (!selected?.id) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/projects/${encodeURIComponent(String(selected.id))}/publish`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "Không xuất bản được dự án.");
      setNotice("Dự án đã được xuất bản.");
      await load(selected.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không xuất bản được dự án.");
    }
  }

  return (
    <section className="admin-resource" aria-label={`Quản lý ${title ?? resourceLabels[resource]}`}>
      <div className="admin-resource__list admin-panel">
        <div className="admin-resource__list-heading">
          <div><p className="admin-kicker">NỘI DUNG</p><h2>{title ?? resourceLabels[resource]}</h2></div>
          <span className="admin-count">{rows.length}</span>
        </div>
        {description && <p className="admin-resource__description">{description}</p>}
        {canCreate && <button className="admin-button admin-button--quiet admin-resource__new" onClick={startNew} type="button">＋ Tạo mục mới</button>}
        <div className="admin-resource__rows" aria-busy={loading}>
          {loading ? <p className="admin-muted">Đang tải dữ liệu…</p> : orderedRows.length === 0 ? (
            <p className="admin-resource__empty">{error ? "Không tải được danh sách." : "Chưa có dữ liệu trong database."}</p>
          ) : orderedRows.map((row, index) => (
            <button
              aria-current={selected?.id === row.id ? "true" : undefined}
              className={`admin-resource__row${selected?.id === row.id ? " is-active" : ""}`}
              key={String(row.id ?? index)}
              onClick={() => choose(row)}
              type="button"
            >
              {resource === "media" && <img className="admin-resource__thumb" src={`/api/admin/media/${encodeURIComponent(String(row.id))}`} alt="" loading="lazy" />}
              <span className="admin-resource__row-copy"><strong>{rowLabel(resource, row, index)}</strong><small>{String(row.status ?? (row.is_public === false ? "Ẩn" : "Đang quản lý"))}</small></span>
              <span aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </div>

      <div className="admin-resource__editor admin-panel">
        <div className="admin-resource__editor-heading">
          <div>
            <p className="admin-kicker">{isNew ? "MỤC MỚI" : selected ? "ĐANG CHỈNH SỬA" : "CHI TIẾT"}</p>
            <h2>{isNew ? "Tạo nội dung" : selected ? rowLabel(resource, selected, 0) : "Chọn một mục"}</h2>
          </div>
          <span className="admin-resource__id">{selected?.id ? `ID · ${String(selected.id).slice(0, 8)}` : singleton ? "BẢN GHI ĐƠN" : "NỘI DUNG"}</span>
        </div>

        {readOnly && <div className="admin-inline-note">Thư viện ảnh dùng cho dự án và thẻ lanyard. Tải ảnh lên từ trình chỉnh sửa của từng nội dung; ảnh đang được dùng sẽ được bảo vệ khỏi xóa.</div>}
        {resource === "messages" && selected && (
          <div className="admin-message-preview">
            <p><strong>{String(selected.sender_name ?? "Người gửi chưa rõ")}</strong><span>{String(selected.sender_email ?? "")}</span></p>
            {typeof selected.subject === "string" && <p><strong>{selected.subject}</strong></p>}
            <p>{String(selected.message ?? "")}</p>
          </div>
        )}

        {resource === "media" && selected?.id ? (
          <div className="admin-media-detail">
            <img src={`/api/admin/media/${encodeURIComponent(String(selected.id))}`} alt={String(selected.alt_text ?? "Ảnh trong thư viện")} />
            <div><strong>{String(selected.storage_key ?? "Tệp ảnh")}</strong><span>{String(selected.mime_type ?? "image")}{selected.byte_size ? ` · ${Math.ceil(Number(selected.byte_size) / 1024)} KB` : ""}</span><small>{String(selected.alt_text ?? "Chưa có alt text")}</small></div>
          </div>
        ) : null}

        {resource !== "media" && (selected || isNew) && (
          <div className="admin-fields">
            {visibleFields.filter((field) => projectGroupsEnabled || !["group_id", "item_type"].includes(field)).map((field) => {
              const type = fieldType(resource, field);
              const value = draft[field];
              if (type === "checkbox") return <label className="admin-field-check" key={field}><input checked={value === true} onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.checked }))} type="checkbox" /><span>{fieldLabels[field] ?? field}</span></label>;
              if (type === "message-status" || type === "project-status") {
                const choices: [string, string][] = type === "message-status" ? [["new", "Mới"], ["read", "Đã xem"], ["replied", "Đã phản hồi"], ["archived", "Đã lưu trữ"]] : [["draft", "Bản nháp"], ["archived", "Đã lưu trữ"]];
                return <label key={field}>{fieldLabels[field] ?? field}<select onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))} value={String(value ?? "new")}>{choices.map(([option, label]) => <option key={option} value={option}>{label}</option>)}</select></label>;
              }
              const normalized = type === "date" ? String(value ?? "").slice(0, 10) : String(value ?? "");
              const inputId = `admin-${resource}-${field}`;
              const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft((current) => ({ ...current, [field]: type === "date" && !event.target.value ? null : type === "number" ? Number(event.target.value) : event.target.value }));
              return <label className={type === "textarea" ? "is-wide" : undefined} htmlFor={inputId} key={field}>{fieldLabels[field] ?? field}
                {type === "textarea" ? <textarea id={inputId} onChange={onChange} rows={4} value={normalized} /> : <input id={inputId} maxLength={field === "email" ? 320 : field === "slug" ? 120 : field === "url" || field.endsWith("_url") ? 2048 : undefined} min={type === "number" ? 0 : undefined} onChange={onChange} type={type} value={normalized} />}
              </label>;
            })}
          </div>
        )}
        {resource === "media" && <p className="admin-resource__hint">Gỡ ảnh khỏi thẻ hoặc dự án trước khi xóa tệp khỏi thư viện.</p>}
        {resource !== "media" && <p className="admin-resource__hint">Các trường hiển thị trên portfolio được lưu trực tiếp vào database và API nội dung.</p>}

        {error && <p className="admin-form-error" role="alert">{error}</p>}
        {notice && <p className="admin-form-success" role="status">{notice}</p>}
        <div className="admin-resource__actions">
          {resource === "projects" && selected?.status !== "published" && (
            <button className="admin-button admin-button--outline" disabled={saving} onClick={publish} type="button">Xuất bản dự án</button>
          )}
          {canDelete && selected && !isNew && <button className="admin-button admin-button--danger" onClick={remove} type="button">Xóa</button>}
          {!readOnly && (selected || isNew) && (
            <button className="admin-button admin-button--primary" disabled={saving} onClick={save} type="button">{saving ? "Đang lưu…" : isNew ? "Tạo mục" : "Lưu thay đổi"}</button>
          )}
        </div>
      </div>
    </section>
  );
}
