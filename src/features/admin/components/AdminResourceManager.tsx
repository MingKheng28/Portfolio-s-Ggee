"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Row = Record<string, unknown>;
type ResourceKey = "profile" | "settings" | "projects" | "project-groups" | "skills" | "services" | "process-steps" | "experiences" | "social-links" | "faqs" | "messages" | "media";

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
  messages: ["status", "read_at", "replied_at"],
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
  profile: "Hồ sơ", settings: "Cài đặt trang", projects: "Dự án", "project-groups": "Nhóm dự án",
  skills: "Kỹ năng", services: "Dịch vụ", "process-steps": "Quy trình", experiences: "Kinh nghiệm",
  "social-links": "Liên kết mạng xã hội", faqs: "Câu hỏi thường gặp", messages: "Tin nhắn liên hệ", media: "Tệp media"
};

function editableDraft(resource: ResourceKey, row: Row, projectGroupsEnabled: boolean) {
  const fields = editableFields[resource].filter((field) => projectGroupsEnabled || !["group_id", "item_type"].includes(field));
  return Object.fromEntries(fields.map((field) => [field, row[field] ?? null]));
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

export function AdminResourceManager({ resource }: { resource: ResourceKey }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [editor, setEditor] = useState("{}");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [projectGroupsEnabled, setProjectGroupsEnabled] = useState(false);
  const readOnly = resource === "media";
  const singleton = resource === "profile" || resource === "settings";
  const canCreate = !readOnly && resource !== "messages" && (!singleton || rows.length === 0);
  const canDelete = !readOnly && !singleton && resource !== "messages";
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
      setEditor(JSON.stringify(nextSelected ? editableDraft(resource, nextSelected, nextProjectGroupsEnabled) : newDraft(resource, nextProjectGroupsEnabled), null, 2));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu.");
      setRows([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  }, [resource, resourceUrl]);

  useEffect(() => { void load(); }, [load]);

  const orderedRows = useMemo(() => rows, [rows]);

  function choose(row: Row) {
    setSelected(row);
    setIsNew(false);
    setNotice("");
    setEditor(JSON.stringify(editableDraft(resource, row, projectGroupsEnabled), null, 2));
  }

  function startNew() {
    setSelected(null);
    setIsNew(true);
    setNotice("");
    setError("");
    setEditor(JSON.stringify(newDraft(resource, projectGroupsEnabled), null, 2));
  }

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    let body: unknown;
    try {
      body = JSON.parse(editor);
    } catch {
      setError("JSON chưa hợp lệ. Kiểm tra dấu ngoặc và dấu phẩy rồi thử lại.");
      setSaving(false);
      return;
    }

    const target = singleton ? resourceUrl : selected?.id ? `${resourceUrl}/${encodeURIComponent(String(selected.id))}` : resourceUrl;
    const method = isNew ? "POST" : "PATCH";

    try {
      const response = await fetch(target, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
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
    <section className="admin-resource" aria-label={`Quản lý ${resourceLabels[resource]}`}>
      <div className="admin-resource__list admin-panel">
        <div className="admin-resource__list-heading">
          <div><p className="admin-kicker">NỘI DUNG</p><h2>{resourceLabels[resource]}</h2></div>
          <span className="admin-count">{rows.length}</span>
        </div>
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
          <span className="admin-resource__id">{selected?.id ? `ID · ${String(selected.id).slice(0, 8)}` : singleton ? "BẢN GHI ĐƠN" : "JSON"}</span>
        </div>

        {readOnly && <div className="admin-inline-note">Tệp đang ở chế độ xem. API upload cần cấu hình bucket Storage trước khi bật ghi.</div>}
        {resource === "messages" && selected && (
          <div className="admin-message-preview">
            <p><strong>{String(selected.sender_name ?? "Người gửi chưa rõ")}</strong><span>{String(selected.sender_email ?? "")}</span></p>
            <p>{String(selected.message ?? "")}</p>
          </div>
        )}

        <label className="admin-json-label" htmlFor="admin-resource-json">Payload có thể chỉnh sửa</label>
        <textarea
          className="admin-json-editor"
          disabled={readOnly || (!selected && !isNew)}
          id="admin-resource-json"
          onChange={(event) => setEditor(event.target.value)}
          spellCheck={false}
          value={editor}
        />
        <p className="admin-resource__hint">Các trường chỉ đọc như ID và thời điểm tạo sẽ được server bỏ qua. Luôn kiểm tra lại nội dung trước khi lưu.</p>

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
