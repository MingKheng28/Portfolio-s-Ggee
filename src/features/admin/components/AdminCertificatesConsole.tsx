"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type CertificateType = "certificate" | "degree" | "award";
type CertificateStatus = "draft" | "published" | "archived";

type CertificateImage = {
  assetId: string;
  url: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  altText: string;
};

type Certificate = {
  id: string;
  label: string;
  certificateType: CertificateType;
  status: CertificateStatus;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  image: CertificateImage | null;
};

type ApiError = { error?: { message?: string; fields?: Record<string, string[]> } };
type UploadSummary = { assetId: string; url: string; mimeType: string; byteSize: number; width: number | null; height: number | null; altText: string };

const TYPE_LABELS: Record<CertificateType, string> = {
  certificate: "Chứng chỉ",
  degree: "Bằng cấp",
  award: "Giấy khen"
};
const STATUS_LABELS: Record<CertificateStatus, string> = {
  draft: "Bản nháp",
  published: "Đã xuất bản",
  archived: "Đã lưu trữ"
};

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  if (response.status === 204) return undefined as T;
  const payload = await response.json() as T & ApiError;
  if (!response.ok) throw Object.assign(new Error(payload.error?.message ?? "Không thể hoàn tất yêu cầu."), { fields: payload.error?.fields });
  return payload;
}

function formatDate(value: string) {
  try { return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); } catch { return "—"; }
}

const blankForm = { label: "", certificateType: "certificate" as CertificateType, sortOrder: 0, imageAssetId: "", previewUrl: "", altText: "" };

export function AdminCertificatesConsole() {
  const [items, setItems] = useState<Certificate[]>([]);
  const [selected, setSelected] = useState<Certificate | null>(null);
  const [form, setForm] = useState({ ...blankForm });
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploaded, setUploaded] = useState<UploadSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const search = new URLSearchParams({ limit: "100" });
    if (statusFilter) search.set("status", statusFilter);
    if (typeFilter) search.set("type", typeFilter);
    try {
      const result = await requestJson<{ data: Certificate[] }>(`/api/admin/certificates?${search}`);
      setItems(result.data);
      setSelected((current) => current ? result.data.find((item) => item.id === current.id) ?? null : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được danh sách chứng chỉ.");
    } finally { setLoading(false); }
  }, [statusFilter, typeFilter]);

  useEffect(() => { void load(); }, [load]);

  function reset() {
    setSelected(null);
    setForm({ ...blankForm });
    setUploaded(null);
    setUploadFile(null);
    setUploadAlt("");
    setFields({});
    setError("");
    setMessage("");
  }

  function choose(certificate: Certificate) {
    setSelected(certificate);
    setForm({
      label: certificate.label,
      certificateType: certificate.certificateType,
      sortOrder: certificate.sortOrder,
      imageAssetId: certificate.image?.assetId ?? "",
      previewUrl: certificate.image?.url ?? "",
      altText: certificate.image?.altText ?? ""
    });
    setUploaded(null);
    setUploadFile(null);
    setUploadAlt("");
    setFields({});
    setError("");
    setMessage("");
  }

  async function uploadSelected() {
    if (!uploadFile) return;
    setBusy(true); setError(""); setMessage(""); setFields({});
    try {
      const intent = await requestJson<{ data: { uploadId: string; uploadUrl: string } }>("/api/admin/media/uploads", {
        method: "POST", body: JSON.stringify({ fileName: uploadFile.name, mimeType: uploadFile.type, byteSize: uploadFile.size, altText: uploadAlt.trim() })
      });
      const stored = await fetch(intent.data.uploadUrl, { method: "PUT", headers: { "Content-Type": uploadFile.type, "x-upsert": "false" }, body: uploadFile });
      if (!stored.ok) throw new Error("Storage từ chối tệp. Hãy thử tải lại.");
      const complete = await requestJson<{ data: UploadSummary }>("/api/admin/media/uploads/complete", {
        method: "POST", body: JSON.stringify({ uploadId: intent.data.uploadId })
      });
      const asset = complete.data;
      setForm((current) => ({ ...current, imageAssetId: asset.assetId, previewUrl: asset.url, altText: asset.altText }));
      setUploaded(asset);
      setUploadFile(null);
      setUploadAlt("");
      setMessage("Ảnh đã được xác minh. Lưu mục để gắn ảnh này vào chứng chỉ.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được ảnh.");
    } finally { setBusy(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage(""); setFields({});
    const payload = {
      label: form.label,
      certificateType: form.certificateType,
      imageAssetId: form.imageAssetId,
      sortOrder: Number(form.sortOrder)
    };
    try {
      const result = selected
        ? await requestJson<{ data: Certificate }>(`/api/admin/certificates/${selected.id}`, { method: "PATCH", body: JSON.stringify({ ...payload, expectedUpdatedAt: selected.updatedAt }) })
        : await requestJson<{ data: Certificate }>("/api/admin/certificates", { method: "POST", body: JSON.stringify(payload) });
      await load();
      if (result?.data) choose(result.data);
      setMessage(selected ? "Đã lưu thay đổi." : "Đã tạo bản nháp chứng chỉ.");
    } catch (cause) {
      if (cause && typeof cause === "object" && "fields" in cause && cause.fields) setFields(cause.fields as Record<string, string[]>);
      setError(cause instanceof Error ? cause.message : "Không lưu được chứng chỉ.");
    } finally { setBusy(false); }
  }

  async function lifecycle(action: "publish" | "unpublish" | "archive") {
    if (!selected) return;
    setBusy(true); setError(""); setMessage(""); setFields({});
    try {
      if (action === "archive" && !window.confirm("Lưu trữ mục này? Ảnh vẫn được giữ, mục sẽ rời khỏi gallery công khai.")) { setBusy(false); return; }
      await requestJson(action === "archive" ? `/api/admin/certificates/${selected.id}` : `/api/admin/certificates/${selected.id}/${action}`, {
        method: action === "archive" ? "DELETE" : "POST"
      });
      await load();
      if (action === "archive") { reset(); setMessage("Đã lưu trữ mục."); return; }
      setMessage(action === "publish" ? "Đã xuất bản." : "Đã chuyển về bản nháp.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái.");
    } finally { setBusy(false); }
  }

  const stats = {
    total: items.length,
    published: items.filter((item) => item.status === "published").length,
    drafts: items.filter((item) => item.status === "draft").length
  };

  return (
    <section className="admin-project-console" aria-labelledby="admin-certificates-heading">
      <div className="admin-project-console__heading">
        <div>
          <p className="admin-kicker">CERTIFICATES · DEGREES · AWARDS</p>
          <h2 id="admin-certificates-heading">Chứng chỉ &amp; thành tích</h2>
          <p>Quản lý thư viện chứng chỉ dạng ảnh. Mục đã xuất bản mới xuất hiện trong gallery công khai.</p>
        </div>
        <div className="admin-project-console__actions">
          <button className="admin-button admin-button--primary" onClick={reset} type="button">+ Thêm mục</button>
        </div>
      </div>
      <div className="admin-project-console__stats" aria-live="polite">
        <span><strong>{stats.total}</strong> trong danh sách</span>
        <span><strong>{stats.published}</strong> đã xuất bản</span>
        <span><strong>{stats.drafts}</strong> bản nháp</span>
      </div>
      <form className="admin-project-filters admin-certificates-filters" onSubmit={(event) => { event.preventDefault(); void load(); }}>
        <label>Loại
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="">Tất cả loại</option>
            <option value="certificate">Chứng chỉ</option>
            <option value="degree">Bằng cấp</option>
            <option value="award">Giấy khen</option>
          </select>
        </label>
        <label>Trạng thái
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="draft">Bản nháp</option>
            <option value="published">Đã xuất bản</option>
            <option value="archived">Đã lưu trữ</option>
          </select>
        </label>
        <button className="admin-button admin-button--secondary" type="submit">Lọc danh sách</button>
      </form>
      {error && <div className="admin-project-message is-error" role="alert"><span>{error}</span><button className="admin-button admin-button--secondary" onClick={() => void load()} type="button">Thử lại</button></div>}
      {message && <div className="admin-project-message is-success" role="status">{message}</div>}

      <div className="admin-groups-layout admin-certificates-layout">
        <div className="admin-groups-list" aria-label="Danh sách chứng chỉ">
          {loading && <p className="admin-project-loading" role="status">Đang tải danh sách…</p>}
          {!loading && !error && items.length === 0 && (
            <div className="admin-project-empty"><span>00</span><div><strong>Chưa có chứng chỉ nào</strong><p>Thêm một mục draft, tải ảnh rồi xuất bản để hiện trong gallery.</p></div></div>
          )}
          {items.map((item) => (
            <button className={`admin-group-row admin-certificates-row${selected?.id === item.id ? " is-selected" : ""}`} key={item.id} onClick={() => choose(item)} type="button">
              <span className="admin-certificates-row__thumb">
                {item.image?.url ? <img src={item.image.url} alt="" loading="lazy" /> : <span aria-hidden="true">✳</span>}
              </span>
              <span className="admin-group-row__copy">
                <strong>{item.label}</strong>
                <small>{TYPE_LABELS[item.certificateType]} · {STATUS_LABELS[item.status]} · Cập nhật {formatDate(item.updatedAt)}</small>
              </span>
              <span className="admin-group-row__count">{item.sortOrder}</span>
            </button>
          ))}
        </div>

        <form className="admin-project-panel admin-group-form" onSubmit={save}>
          <div className="admin-project-panel__heading">
            <span>{selected ? "EDIT" : "NEW"}</span>
            <div>
              <h3>{selected ? "Biên tập chứng chỉ" : "Tạo chứng chỉ"}</h3>
              <p>Label và loại chỉ dùng trong quản trị. Public chỉ hiển thị ảnh và alt text.</p>
            </div>
            {selected && <span className={`admin-project-badge is-${selected.status}`}>{STATUS_LABELS[selected.status]}</span>}
          </div>
          <div className="admin-project-form__grid">
            <label className="is-wide">Label nội bộ
              <input required maxLength={180} value={form.label} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} placeholder="Ví dụ: Chứng chỉ tiếng Nhật N2" />
            </label>
            <label>Loại chứng nhận
              <select value={form.certificateType} onChange={(event) => setForm((current) => ({ ...current, certificateType: event.target.value as CertificateType }))}>
                <option value="certificate">Chứng chỉ</option>
                <option value="degree">Bằng cấp</option>
                <option value="award">Giấy khen</option>
              </select>
            </label>
            <label>Thứ tự
              <input required type="number" min={0} max={1000000} value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: Number(event.target.value) }))} />
            </label>
          </div>

          <div className="admin-project-panel__subheading" >
            <h4>Ảnh chứng chỉ</h4>
            <p>Ảnh tải qua upload intent, lưu trong Storage private và chỉ public khi mục đã xuất bản.</p>
          </div>
          <div className="admin-media-upload">
            <label>Chọn ảnh
              <input accept="image/jpeg,image/png,image/webp" type="file" onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)} />
            </label>
            <label>Alt text tiếng Việt
              <input maxLength={300} required value={uploadAlt} onChange={(event) => setUploadAlt(event.target.value)} placeholder="Mô tả trung thực nội dung ảnh trước khi tải" />
            </label>
            <button className="admin-button admin-button--secondary" disabled={busy || !uploadFile || !uploadAlt.trim()} onClick={() => void uploadSelected()} type="button">
              {busy ? "Đang tải…" : "Tải và xác minh ảnh"}
            </button>
          </div>
          {form.previewUrl
            ? <figure className="admin-certificates-preview">
                <img src={form.previewUrl} alt={form.altText || ""} />
                <figcaption>{form.altText || "Chưa có alt text"}</figcaption>
              </figure>
            : <p className="admin-form-help">Chưa chọn ảnh. Hãy xem kỹ ảnh, che thông tin cá nhân không muốn công khai trước khi tải lên.</p>}
          {uploaded && <p className="admin-form-help">Ảnh mới chưa được gắn vào mục. Nhấn lưu để hoàn tất.</p>}

          {Object.entries(fields).map(([field, messages]) => <p className="admin-form-error" key={field}>{field}: {messages.join(" ")}</p>)}
          <div className="admin-project-editor__actions">
            <button className="admin-button admin-button--primary" disabled={busy} type="submit">
              {busy ? "Đang lưu…" : selected ? "Lưu thay đổi" : "Tạo bản nháp"}
            </button>
            {selected && selected.status !== "published" && (
              <button className="admin-button admin-button--secondary" disabled={busy} onClick={() => void lifecycle("publish")} type="button">
                {selected.status === "archived" ? "Khôi phục & xuất bản" : "Xuất bản"}
              </button>
            )}
            {selected && selected.status === "published" && (
              <button className="admin-button admin-button--secondary" disabled={busy} onClick={() => void lifecycle("unpublish")} type="button">Gỡ xuất bản</button>
            )}
            {selected && selected.status !== "archived" && (
              <button className="admin-button admin-button--danger" disabled={busy} onClick={() => void lifecycle("archive")} type="button">Lưu trữ</button>
            )}
          </div>
          {selected && <p className="admin-form-help">Trạng thái chỉ đổi qua các nút lifecycle; form không chỉnh được trạng thái hay thời gian xuất bản.</p>}
        </form>
      </div>
    </section>
  );
}
