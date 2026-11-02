"use client";

import { useCallback, useEffect, useState } from "react";

type Group = {
  id: string;
  slug: string;
  sortOrder: number;
  isPublic: boolean;
  updatedAt: string;
  translations: { vi: { name: string; description: string }; en: { name: string; description: string } | null };
  counts: { draft: number; published: number; archived: number; total: number };
};

async function callApi<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  if (response.status === 204) return undefined as T;
  const payload = await response.json() as T & { error?: { message?: string; fields?: Record<string, string[]> } };
  if (!response.ok) throw Object.assign(new Error(payload.error?.message ?? "Không thể hoàn tất thao tác."), { fields: payload.error?.fields });
  return payload;
}

const blank = { slug: "", sortOrder: 0, isPublic: true, translations: { vi: { name: "", description: "" }, en: null as null | { name: string; description: string } } };

export function AdminProjectGroupsConsole() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState<Group | null>(null);
  const [form, setForm] = useState({ ...blank });
  const [enEnabled, setEnEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await callApi<{ data: Group[] }>("/api/admin/project-groups");
      setGroups(result.data);
      setSelected((current) => current ? result.data.find((group) => group.id === current.id) ?? null : null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không tải được nhóm."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  function reset() {
    setSelected(null); setForm({ ...blank }); setEnEnabled(false); setFields({}); setError(""); setMessage("");
  }
  function choose(group: Group) {
    setSelected(group);
    setForm({
      slug: group.slug, sortOrder: group.sortOrder, isPublic: group.isPublic,
      translations: { vi: { ...group.translations.vi }, en: group.translations.en ? { ...group.translations.en } : null }
    });
    setEnEnabled(Boolean(group.translations.en)); setFields({}); setError(""); setMessage("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage(""); setFields({});
    const payload = { ...form, translations: { vi: form.translations.vi, en: enEnabled ? form.translations.en ?? { name: "", description: "" } : null }, ...(selected ? { expectedUpdatedAt: selected.updatedAt } : {}) };
    try {
      const result = await callApi<{ data: Group }>(selected ? `/api/admin/project-groups/${selected.id}` : "/api/admin/project-groups", {
        method: selected ? "PATCH" : "POST", body: JSON.stringify(payload)
      });
      await load();
      if (result?.data) choose(result.data);
      setMessage(selected ? "Đã cập nhật nhóm." : "Đã tạo nhóm mới.");
    } catch (cause) {
      if (cause && typeof cause === "object" && "fields" in cause && cause.fields) setFields(cause.fields as Record<string, string[]>);
      setError(cause instanceof Error ? cause.message : "Không lưu được nhóm.");
    } finally { setBusy(false); }
  }

  async function remove() {
    if (!selected || !window.confirm("Xóa nhóm này? Nhóm đang được dự án sử dụng sẽ bị từ chối.")) return;
    setBusy(true); setError(""); setMessage("");
    try { await callApi(`/api/admin/project-groups/${selected.id}`, { method: "DELETE" }); reset(); await load(); setMessage("Đã xóa nhóm."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Không xóa được nhóm."); }
    finally { setBusy(false); }
  }

  return (
    <section className="admin-project-console" aria-labelledby="admin-groups-heading">
      <div className="admin-project-console__heading"><div><p className="admin-kicker">TAXONOMY · LOCALIZED CONTENT</p><h2 id="admin-groups-heading">Nhóm nội dung</h2><p>Sắp xếp nhóm, quản lý bản dịch và xem số lượng mục theo trạng thái.</p></div><button className="admin-button admin-button--primary" onClick={reset} type="button">+ Tạo nhóm</button></div>
      {error && <div className="admin-project-message is-error" role="alert">{error}</div>}{message && <div className="admin-project-message is-success" role="status">{message}</div>}
      <div className="admin-groups-layout">
        <div className="admin-groups-list" aria-label="Danh sách nhóm">
          {loading && <p className="admin-project-loading" role="status">Đang tải nhóm…</p>}
          {!loading && groups.length === 0 && <p className="admin-project-empty">Chưa có nhóm nội dung.</p>}
          {groups.map((group) => <button className={`admin-group-row${selected?.id === group.id ? " is-selected" : ""}`} key={group.id} onClick={() => choose(group)} type="button">
            <span className="admin-group-row__order">{String(group.sortOrder).padStart(2, "0")}</span><span className="admin-group-row__copy"><strong>{group.translations.vi.name}</strong><small>{group.slug} · {group.isPublic ? "Đang mở" : "Đang ẩn"}</small></span><span className="admin-group-row__count">{group.counts.total}</span>
          </button>)}
        </div>
        <form className="admin-project-panel admin-group-form" onSubmit={save}>
          <div className="admin-project-panel__heading"><span>{selected ? "EDIT" : "NEW"}</span><div><h3>{selected ? "Sửa nhóm" : "Tạo nhóm"}</h3><p>Slug dùng làm định danh ổn định cho bộ lọc API.</p></div></div>
          <div className="admin-project-form__grid">
            <label>Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} /></label>
            <label>Thứ tự<input required type="number" min={0} max={1000000} value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: Number(event.target.value) }))} /></label>
            <label className="is-wide">Tên VI<input required maxLength={160} value={form.translations.vi.name} onChange={(event) => setForm((current) => ({ ...current, translations: { ...current.translations, vi: { ...current.translations.vi, name: event.target.value } } }))} /></label>
            <label className="is-wide">Mô tả VI<textarea rows={3} maxLength={3000} value={form.translations.vi.description} onChange={(event) => setForm((current) => ({ ...current, translations: { ...current.translations, vi: { ...current.translations.vi, description: event.target.value } } }))} /></label>
            <label className="is-wide admin-project-checkbox"><input type="checkbox" checked={enEnabled} onChange={(event) => setEnEnabled(event.target.checked)} /> Có bản dịch EN</label>
            {enEnabled && <><label className="is-wide">Tên EN<input required maxLength={160} value={form.translations.en?.name ?? ""} onChange={(event) => setForm((current) => ({ ...current, translations: { ...current.translations, en: { name: event.target.value, description: current.translations.en?.description ?? "" } } }))} /></label><label className="is-wide">Mô tả EN<textarea rows={3} value={form.translations.en?.description ?? ""} onChange={(event) => setForm((current) => ({ ...current, translations: { ...current.translations, en: { name: current.translations.en?.name ?? "", description: event.target.value } } }))} /></label></>}
            <label className="is-wide admin-project-checkbox"><input type="checkbox" checked={form.isPublic} onChange={(event) => setForm((current) => ({ ...current, isPublic: event.target.checked }))} /> Cho phép hiện nhóm khi có nội dung đã xuất bản</label>
          </div>
          {Object.entries(fields).map(([field, messages]) => <p className="admin-form-error" key={field}>{field}: {messages.join(" ")}</p>)}
          <div className="admin-group-form__counts">{selected ? <><span><strong>{selected.counts.draft}</strong> draft</span><span><strong>{selected.counts.published}</strong> published</span><span><strong>{selected.counts.archived}</strong> archived</span></> : <span>Nhóm chưa có mục.</span>}</div>
          <div className="admin-project-editor__actions"><button className="admin-button admin-button--primary" disabled={busy} type="submit">{busy ? "Đang lưu…" : selected ? "Lưu nhóm" : "Tạo nhóm"}</button>{selected && <button className="admin-button admin-button--danger" disabled={busy || selected.counts.total > 0} onClick={() => void remove()} type="button">Xóa nhóm</button>}</div>
          {selected?.counts.total ? <p className="admin-form-help">Không thể xóa nhóm đang được mục nội dung tham chiếu. Hãy phân loại lại các mục trước.</p> : null}
        </form>
      </div>
    </section>
  );
}
