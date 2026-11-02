"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Translation = {
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  challenge: string;
  approach: string;
  outcome: string;
  seoTitle: string;
  seoDescription: string;
};
type TranslationEditorField = Exclude<keyof Translation, "seoTitle" | "seoDescription">;
type MediaItem = {
  assetId: string;
  url: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  sortOrder: number;
  translations: { vi: { altText: string; caption: string | null }; en: { altText: string; caption: string | null } | null };
};
type Project = {
  id: string;
  slug: string;
  itemType: "project" | "product";
  status: "draft" | "published" | "archived";
  featured: boolean;
  sortOrder: number;
  updatedAt: string;
  groupId: string | null;
  group: { id: string; slug: string; translations: { vi: { name: string }; en: { name: string } } } | null;
  clientName: string | null;
  role: string | null;
  year: number | null;
  projectUrl: string | null;
  repositoryUrl: string | null;
  coverAssetId: string | null;
  translations: { vi: Translation; en: Translation | null };
  artwork: null | {
    medium: string | null; technique: string | null; support: string | null;
    widthCm: number | null; heightCm: number | null; seriesName: string | null;
    createdYear: number | null; orientation: "portrait" | "landscape" | "square" | null;
    rightsStatus: "unverified" | "approved"; rightsNote: string | null;
    rightsApprovedBy: string | null; rightsApprovedByLabel: string | null; rightsApprovedAt: string | null;
  };
  media: MediaItem[];
  skills: Array<{ id: string; name: string }>;
};
type Group = { id: string; slug: string; translations: { vi: { name: string }; en: { name: string } | null } };
type ListItem = Pick<Project, "id" | "slug" | "itemType" | "status" | "featured" | "updatedAt" | "coverAssetId" | "media" | "translations" | "group">;
type ApiError = { error?: { message?: string; fields?: Record<string, string[]> } };

const EMPTY_TRANSLATION: Translation = {
  title: "", subtitle: "", summary: "", description: "", challenge: "", approach: "", outcome: "", seoTitle: "", seoDescription: ""
};
const TRANSLATION_EDITOR_FIELDS: TranslationEditorField[] = ["title", "subtitle", "summary", "challenge", "approach", "outcome", "description"];
const TRANSLATION_FIELD_LABELS: Record<TranslationEditorField, string> = {
  title: "Tiêu đề", subtitle: "Tiêu đề phụ", summary: "Tóm tắt", challenge: "Thử thách",
  approach: "Cách tiếp cận", outcome: "Kết quả", description: "Mô tả chi tiết"
};
const EMPTY_ARTWORK = { medium: "", technique: "", support: "", widthCm: "", heightCm: "", seriesName: "", createdYear: "", orientation: "" as "" | "portrait" | "landscape" | "square", rightsNote: "" };

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  if (response.status === 204) return undefined as T;
  const payload = await response.json() as T & ApiError;
  if (!response.ok) throw Object.assign(new Error(payload.error?.message ?? "Không thể hoàn tất yêu cầu."), { fields: payload.error?.fields });
  return payload;
}

function statusLabel(status: Project["status"]) {
  return status === "published" ? "Đã xuất bản" : status === "archived" ? "Đã lưu trữ" : "Bản nháp";
}
function formatDate(value: string) {
  try { return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value)); } catch { return "—"; }
}
function emptyMedia(assetId: string, url: string, altText: string, mimeType: string, byteSize: number, width: number | null, height: number | null): MediaItem {
  return { assetId, url, mimeType, byteSize, width, height, sortOrder: 0, translations: { vi: { altText, caption: null }, en: null } };
}

export function AdminProjectsList() {
  const router = useRouter();
  const [data, setData] = useState<ListItem[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (next?: string | null, append = false) => {
    setLoading(true);
    setError("");
    const search = new URLSearchParams({ limit: "24" });
    if (status) search.set("status", status);
    if (type) search.set("type", type);
    if (group) search.set("group", group);
    if (query.trim()) search.set("q", query.trim());
    if (next) search.set("cursor", next);
    try {
      const [projects, groupPayload] = await Promise.all([
        requestJson<{ data: ListItem[]; pagination: { nextCursor: string | null } }>(`/api/admin/projects?${search}`),
        requestJson<{ data: Group[] }>("/api/admin/project-groups")
      ]);
      setData((current) => append ? [...current, ...projects.data] : projects.data);
      setNextCursor(projects.pagination.nextCursor);
      setCursor(next ?? null);
      setGroups(groupPayload.data);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Không tải được danh sách dự án.";
      setError(message);
      if (message.includes("Phiên quản trị")) router.replace("/admin/login");
    } finally { setLoading(false); }
  }, [group, query, router, status, type]);

  useEffect(() => { void load(null, false); }, [load]);
  const counts = useMemo(() => ({ total: data.length, published: data.filter((row) => row.status === "published").length, drafts: data.filter((row) => row.status === "draft").length }), [data]);

  return (
    <section className="admin-project-console" aria-labelledby="admin-projects-heading">
      <div className="admin-project-console__heading">
        <div><p className="admin-kicker">ARTWORKS · PROJECTS · PRODUCTS</p><h2 id="admin-projects-heading">Thư viện nội dung</h2><p>Danh sách đọc trực tiếp từ API quản trị. Draft chỉ hiển thị trong khu vực này.</p></div>
        <div className="admin-project-console__actions"><Link className="admin-button admin-button--secondary" href="/admin/project-groups">Quản lý nhóm</Link><Link className="admin-button admin-button--primary" href="/admin/projects/new?type=product">+ Thêm tranh</Link></div>
      </div>
      <div className="admin-project-console__stats" aria-live="polite"><span><strong>{counts.total}</strong> trong trang</span><span><strong>{counts.published}</strong> đã xuất bản</span><span><strong>{counts.drafts}</strong> bản nháp</span></div>
      <form className="admin-project-filters" onSubmit={(event) => { event.preventDefault(); void load(null, false); }}>
        <label>Tìm kiếm<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên hoặc slug" /></label>
        <label>Loại<select value={type} onChange={(event) => setType(event.target.value)}><option value="">Tất cả loại</option><option value="product">Tranh / sản phẩm</option><option value="project">Case study</option></select></label>
        <label>Trạng thái<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Tất cả trạng thái</option><option value="draft">Bản nháp</option><option value="published">Đã xuất bản</option><option value="archived">Đã lưu trữ</option></select></label>
        <label>Nhóm<select value={group} onChange={(event) => setGroup(event.target.value)}><option value="">Tất cả nhóm</option>{groups.map((item) => <option key={item.id} value={item.slug}>{item.translations.vi.name}</option>)}</select></label>
        <button className="admin-button admin-button--secondary" type="submit">Lọc thư viện</button>
      </form>
      {error && <div className="admin-project-message is-error" role="alert"><span>{error}</span><button className="admin-button admin-button--secondary" onClick={() => void load(null, false)} type="button">Thử lại</button></div>}
      {!error && loading && <p className="admin-project-loading" role="status">Đang tải nội dung…</p>}
      {!error && !loading && data.length === 0 && <div className="admin-project-empty"><span>00</span><div><strong>Chưa có mục phù hợp</strong><p>Tạo một draft mới hoặc thay đổi bộ lọc.</p></div><Link href="/admin/projects/new?type=product">Thêm artwork →</Link></div>}
      {data.length > 0 && <div className="admin-project-list">
        {data.map((item) => {
          const thumbnail = item.media.find((mediaItem) => mediaItem.assetId === item.coverAssetId) ?? item.media[0];
          return <article className="admin-project-row" key={item.id}>
          <div className="admin-project-row__thumb">{thumbnail?.url ? <img src={thumbnail.url} alt="" loading="lazy" /> : <span aria-hidden="true">✳</span>}</div>
          <div className="admin-project-row__main"><div className="admin-project-row__badges"><span className={`admin-project-badge is-${item.status}`}>{statusLabel(item.status)}</span><span>{item.itemType === "product" ? "Tranh / sản phẩm" : "Case study"}</span></div><h3>{item.translations.vi.title || item.slug}</h3><p>{item.group?.translations.vi.name ?? "Chưa phân nhóm"} · Cập nhật {formatDate(item.updatedAt)}</p></div>
          <Link className="admin-button admin-button--secondary" href={`/admin/projects/${item.id}`}>Mở biên tập <span aria-hidden="true">→</span></Link>
        </article>;
        })}
      </div>}
      {nextCursor && <div className="admin-project-list__more"><button className="admin-button admin-button--secondary" disabled={loading} onClick={() => void load(nextCursor, true)} type="button">{loading ? "Đang tải…" : "Tải trang tiếp"}</button></div>}
    </section>
  );
}

export function AdminProjectEditor({ projectId, initialType = "project" }: { projectId?: string; initialType?: "project" | "product" }) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [itemType, setItemType] = useState<"project" | "product">(initialType);
  const [slug, setSlug] = useState("");
  const [groupId, setGroupId] = useState("");
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState("0");
  const [clientName, setClientName] = useState("");
  const [role, setRole] = useState("");
  const [year, setYear] = useState("");
  const [projectUrl, setProjectUrl] = useState("");
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [vi, setVi] = useState<Translation>(EMPTY_TRANSLATION);
  const [en, setEn] = useState<Translation>(EMPTY_TRANSLATION);
  const [enEnabled, setEnEnabled] = useState(false);
  const [artwork, setArtwork] = useState(EMPTY_ARTWORK);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [coverAssetId, setCoverAssetId] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAlt, setUploadAlt] = useState("");
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(projectId));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const hydrate = useCallback((value: Project) => {
    setProject(value);
    setSlug(value.slug);
    setItemType(value.itemType);
    setGroupId(value.groupId ?? "");
    setFeatured(value.featured);
    setSortOrder(String(value.sortOrder));
    setClientName(value.clientName ?? "");
    setRole(value.role ?? "");
    setYear(value.year === null ? "" : String(value.year));
    setProjectUrl(value.projectUrl ?? "");
    setRepositoryUrl(value.repositoryUrl ?? "");
    setVi(value.translations.vi);
    setEn(value.translations.en ?? EMPTY_TRANSLATION);
    setEnEnabled(Boolean(value.translations.en));
    setMedia(value.media);
    setCoverAssetId(value.coverAssetId ?? "");
    setArtwork(value.artwork ? {
      medium: value.artwork.medium ?? "", technique: value.artwork.technique ?? "", support: value.artwork.support ?? "",
      widthCm: value.artwork.widthCm === null ? "" : String(value.artwork.widthCm), heightCm: value.artwork.heightCm === null ? "" : String(value.artwork.heightCm),
      seriesName: value.artwork.seriesName ?? "", createdYear: value.artwork.createdYear === null ? "" : String(value.artwork.createdYear),
      orientation: value.artwork.orientation ?? "", rightsNote: value.artwork.rightsNote ?? ""
    } : EMPTY_ARTWORK);
  }, []);

  const reload = useCallback(async () => {
    const [groupPayload, projectPayload] = await Promise.all([
      requestJson<{ data: Group[] }>("/api/admin/project-groups"),
      projectId ? requestJson<{ data: Project }>(`/api/admin/projects/${projectId}`) : Promise.resolve(null)
    ]);
    setGroups(groupPayload.data);
    if (projectPayload?.data) hydrate(projectPayload.data);
  }, [hydrate, projectId]);

  useEffect(() => {
    let active = true;
    reload().catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  function setTextField(field: TranslationEditorField, value: string, locale: "vi" | "en") {
    const setter = locale === "vi" ? setVi : setEn;
    setter((current) => ({ ...current, [field]: value }));
  }
  async function saveGallery(projectValue: Project, mediaValue = media, coverValue = coverAssetId) {
    await requestJson(`/api/admin/projects/${projectValue.id}/media`, {
      method: "PUT",
      body: JSON.stringify({
        expectedUpdatedAt: projectValue.updatedAt,
        coverAssetId: coverValue || null,
        items: mediaValue.map((item, index) => ({
          assetId: item.assetId, sortOrder: index,
          translations: { vi: { caption: item.translations.vi.caption }, ...(item.translations.en ? { en: { caption: item.translations.en.caption } } : {}) }
        }))
      })
    });
    await reload();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage(""); setFieldErrors({});
    const write = {
      slug, itemType, groupId: groupId || null, featured, sortOrder: Number(sortOrder), clientName: clientName || null, role: role || null, year: year ? Number(year) : null,
      projectUrl: projectUrl || null, repositoryUrl: repositoryUrl || null, coverAssetId: coverAssetId || null, skills: project?.skills.map((skill) => skill.id) ?? [],
      translations: { vi, en: enEnabled ? en : null },
      artwork: itemType === "product" ? {
        medium: artwork.medium || null, technique: artwork.technique || null, support: artwork.support || null,
        widthCm: artwork.widthCm ? Number(artwork.widthCm) : null, heightCm: artwork.heightCm ? Number(artwork.heightCm) : null,
        seriesName: artwork.seriesName || null, createdYear: artwork.createdYear ? Number(artwork.createdYear) : null,
        orientation: artwork.orientation || null, rightsNote: artwork.rightsNote || null
      } : null
    };
    try {
      const result = projectId
        ? await requestJson<{ data: Project }>(`/api/admin/projects/${projectId}`, { method: "PATCH", body: JSON.stringify({ ...write, expectedUpdatedAt: project?.updatedAt }) })
        : await requestJson<{ data: Project }>("/api/admin/projects", { method: "POST", body: JSON.stringify(write) });
      let saved = result.data;
      if (media.length > 0 || coverAssetId) {
        await saveGallery(saved, media, coverAssetId);
        const fresh = await requestJson<{ data: Project }>(`/api/admin/projects/${saved.id}`);
        saved = fresh.data;
      }
      hydrate(saved);
      setMessage("Đã lưu bản nháp.");
      if (!projectId) router.replace(`/admin/projects/${saved.id}`);
    } catch (cause) {
      if (cause && typeof cause === "object" && "fields" in cause && cause.fields) setFieldErrors(cause.fields as Record<string, string[]>);
      setError(cause instanceof Error ? cause.message : "Không lưu được nội dung.");
    } finally { setBusy(false); }
  }

  async function uploadSelected() {
    if (!uploadFile) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const intent = await requestJson<{ data: { uploadId: string; uploadUrl: string } }>("/api/admin/media/uploads", {
        method: "POST", body: JSON.stringify({ fileName: uploadFile.name, mimeType: uploadFile.type, byteSize: uploadFile.size, altText: uploadAlt.trim() })
      });
      const uploaded = await fetch(intent.data.uploadUrl, { method: "PUT", headers: { "Content-Type": uploadFile.type, "x-upsert": "false" }, body: uploadFile });
      if (!uploaded.ok) throw new Error("Storage từ chối tệp. Hãy thử tải lại.");
      const complete = await requestJson<{ data: { assetId: string; url: string; mimeType: string; byteSize: number; width: number | null; height: number | null; altText: string } }>("/api/admin/media/uploads/complete", {
        method: "POST", body: JSON.stringify({ uploadId: intent.data.uploadId })
      });
      const asset = complete.data;
      const item = emptyMedia(asset.assetId, asset.url, asset.altText, asset.mimeType, asset.byteSize, asset.width, asset.height);
      setMedia((current) => [...current, { ...item, sortOrder: current.length }]);
      if (!coverAssetId) setCoverAssetId(asset.assetId);
      setUploadFile(null); setUploadAlt(""); setMessage("Ảnh đã được xác minh và thêm vào gallery.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không tải được ảnh."); }
    finally { setBusy(false); }
  }

  async function updateAlt(item: MediaItem) {
    setBusy(true); setError(""); setMessage("");
    try {
      const translations = {
        vi: { altText: item.translations.vi.altText.trim() },
        en: item.translations.en?.altText.trim() ? { altText: item.translations.en.altText.trim() } : null
      };
      await requestJson(`/api/admin/media/${item.assetId}`, { method: "PATCH", body: JSON.stringify({ translations }) });
      setMessage("Đã cập nhật alt text VI/EN.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không cập nhật được alt text."); }
    finally { setBusy(false); }
  }

  async function lifecycle(action: "publish" | "unpublish" | "rights-approval" | "archive") {
    if (!project) return;
    setBusy(true); setError(""); setMessage("");
    try {
      if (action === "archive" && !window.confirm("Lưu trữ mục này? Nội dung vẫn được giữ trong hệ thống.")) return;
      const body = action === "rights-approval" ? { status: "approved", note: artwork.rightsNote || "Quyền công bố đã được admin xác nhận." } : undefined;
      if (action === "rights-approval" && !rightsConfirmed) throw new Error("Xác nhận quyền công bố trước khi tiếp tục.");
      await requestJson(`/api/admin/projects/${project.id}${action === "archive" ? "" : `/${action}`}`, {
        method: action === "archive" ? "DELETE" : "POST", ...(body ? { body: JSON.stringify(body) } : {})
      });
      if (action === "archive") { router.replace("/admin/projects"); return; }
      await reload();
      setRightsConfirmed(false);
      setMessage(action === "publish" ? "Đã xuất bản." : action === "unpublish" ? "Đã chuyển về bản nháp." : "Đã ghi nhận xác nhận quyền công bố.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật trạng thái."); }
    finally { setBusy(false); }
  }

  function moveMedia(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= media.length) return;
    setMedia((current) => { const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next.map((item, order) => ({ ...item, sortOrder: order })); });
  }

  if (loading) return <p className="admin-project-loading" role="status">Đang tải dữ liệu biên tập…</p>;
  if (error && !projectId && groups.length === 0) return <div className="admin-project-message is-error" role="alert">{error}<button onClick={() => { setError(""); setLoading(true); void reload().catch((cause) => setError(cause.message)).finally(() => setLoading(false)); }} type="button">Thử lại</button></div>;

  return (
    <section className="admin-project-editor">
      <div className="admin-project-editor__top"><Link href="/admin/projects">← Quay lại thư viện</Link>{project && <div className="admin-project-editor__state"><span className={`admin-project-badge is-${project.status}`}>{statusLabel(project.status)}</span><span>Cập nhật {formatDate(project.updatedAt)}</span></div>}</div>
      <div className="admin-project-console__heading"><div><p className="admin-kicker">CONTENT EDITOR</p><h2>{projectId ? "Biên tập nội dung" : "Tạo mục mới"}</h2><p>Phần nội dung, media và trạng thái được lưu qua các API quản trị riêng.</p></div></div>
      {error && <div className="admin-project-message is-error" role="alert">{error}</div>}{message && <div className="admin-project-message is-success" role="status">{message}</div>}
      {Object.keys(fieldErrors).length > 0 && <div className="admin-project-message is-error" role="alert"><strong>Kiểm tra các trường:</strong><ul>{Object.entries(fieldErrors).map(([key, errors]) => <li key={key}>{key}: {errors.join(" ")}</li>)}</ul></div>}

      <form className="admin-project-form" onSubmit={submit}>
        <section className="admin-project-panel"><div className="admin-project-panel__heading"><span>01</span><div><h3>Thông tin chung</h3><p>Slug ổn định, loại nội dung và nhóm trong thư viện.</p></div></div>
          <div className="admin-project-form__grid">
            <label>Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="tac-pham-chua-dat-ten" /></label>
            <label>Loại nội dung<select value={itemType} onChange={(event) => setItemType(event.target.value as "project" | "product")}><option value="product">Tranh / sản phẩm</option><option value="project">Case study</option></select></label>
            <label>Nhóm<select value={groupId} onChange={(event) => setGroupId(event.target.value)}><option value="">Chưa phân nhóm</option>{groups.map((item) => <option key={item.id} value={item.id}>{item.translations.vi.name}</option>)}</select></label>
            <label>Thứ tự<input inputMode="numeric" type="number" min={0} max={1000000} value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} /></label>
            <label>Khách hàng / nguồn<input maxLength={160} value={clientName} onChange={(event) => setClientName(event.target.value)} /></label>
            <label>Vai trò<input maxLength={160} value={role} onChange={(event) => setRole(event.target.value)} /></label>
            <label>Năm<input type="number" min={1990} max={2100} value={year} onChange={(event) => setYear(event.target.value)} /></label>
            <label>Liên kết dự án (HTTPS)<input type="url" value={projectUrl} onChange={(event) => setProjectUrl(event.target.value)} /></label>
            <label>Liên kết repository (HTTPS)<input type="url" value={repositoryUrl} onChange={(event) => setRepositoryUrl(event.target.value)} /></label>
          </div>
          <label className="admin-project-checkbox"><input checked={featured} onChange={(event) => setFeatured(event.target.checked)} type="checkbox" /> Đánh dấu nội dung nổi bật</label>
        </section>

        <section className="admin-project-panel"><div className="admin-project-panel__heading"><span>02</span><div><h3>Nội dung tiếng Việt</h3><p>Tiêu đề và tóm tắt là thông tin bắt buộc trước khi lưu.</p></div></div>
          <div className="admin-project-form__grid">
            <label className="is-wide">Tiêu đề<input required maxLength={200} value={vi.title} onChange={(event) => setTextField("title", event.target.value, "vi")} /></label>
            <label className="is-wide">Tiêu đề phụ<input maxLength={240} value={vi.subtitle} onChange={(event) => setTextField("subtitle", event.target.value, "vi")} /></label>
            <label className="is-wide">Tóm tắt<textarea required rows={3} maxLength={5000} value={vi.summary} onChange={(event) => setTextField("summary", event.target.value, "vi")} /></label>
            {itemType === "project" && <>
              <label className="is-wide">Thử thách<textarea rows={4} value={vi.challenge} onChange={(event) => setTextField("challenge", event.target.value, "vi")} /></label>
              <label className="is-wide">Cách tiếp cận<textarea rows={4} value={vi.approach} onChange={(event) => setTextField("approach", event.target.value, "vi")} /></label>
              <label className="is-wide">Kết quả<textarea rows={4} value={vi.outcome} onChange={(event) => setTextField("outcome", event.target.value, "vi")} /></label>
            </>}
            <label className="is-wide">Mô tả chi tiết<textarea rows={6} value={vi.description} onChange={(event) => setTextField("description", event.target.value, "vi")} /></label>
          </div>
        </section>

        <section className="admin-project-panel"><div className="admin-project-panel__heading"><span>03</span><div><h3>Tiếng Anh</h3><p>Không tạo bản dịch tự động. Trang EN sẽ báo khi dùng nội dung VI dự phòng.</p></div><label className="admin-project-checkbox"><input checked={enEnabled} onChange={(event) => setEnEnabled(event.target.checked)} type="checkbox" /> Có bản dịch EN</label></div>
          {enEnabled && <div className="admin-project-form__grid">
            {TRANSLATION_EDITOR_FIELDS.filter((field) => itemType === "project" || !["challenge", "approach", "outcome"].includes(field)).map((field) => <label className="is-wide" key={field}>{TRANSLATION_FIELD_LABELS[field]}{["summary", "challenge", "approach", "outcome", "description"].includes(field) ? <textarea rows={3} value={en[field]} onChange={(event) => setTextField(field, event.target.value, "en")} /> : <input value={en[field]} onChange={(event) => setTextField(field, event.target.value, "en")} />}</label>)}
          </div>}
        </section>

        {itemType === "product" && <section className="admin-project-panel"><div className="admin-project-panel__heading"><span>04</span><div><h3>Thuộc tính artwork</h3><p>Để trống mọi thông tin chưa được xác minh. Kích thước pixel không phải kích thước vật lý.</p></div></div>
          <div className="admin-project-form__grid">
            <label>Chất liệu<input value={artwork.medium} onChange={(event) => setArtwork((current) => ({ ...current, medium: event.target.value }))} /></label><label>Kỹ thuật<input value={artwork.technique} onChange={(event) => setArtwork((current) => ({ ...current, technique: event.target.value }))} /></label><label>Bề mặt<input value={artwork.support} onChange={(event) => setArtwork((current) => ({ ...current, support: event.target.value }))} /></label>
            <label>Rộng (cm)<input type="number" min="0.01" step="0.01" value={artwork.widthCm} onChange={(event) => setArtwork((current) => ({ ...current, widthCm: event.target.value }))} /></label><label>Cao (cm)<input type="number" min="0.01" step="0.01" value={artwork.heightCm} onChange={(event) => setArtwork((current) => ({ ...current, heightCm: event.target.value }))} /></label><label>Năm sáng tác<input type="number" min="1000" max="2100" value={artwork.createdYear} onChange={(event) => setArtwork((current) => ({ ...current, createdYear: event.target.value }))} /></label>
            <label>Tên bộ tranh<input value={artwork.seriesName} onChange={(event) => setArtwork((current) => ({ ...current, seriesName: event.target.value }))} /></label><label>Hướng tranh<select value={artwork.orientation} onChange={(event) => setArtwork((current) => ({ ...current, orientation: event.target.value as typeof current.orientation }))}><option value="">Chưa xác định</option><option value="portrait">Dọc</option><option value="landscape">Ngang</option><option value="square">Vuông</option></select></label>
            <label className="is-wide">Ghi chú quyền sử dụng<textarea rows={3} value={artwork.rightsNote} onChange={(event) => setArtwork((current) => ({ ...current, rightsNote: event.target.value }))} /></label>
          </div>
          <div className="admin-rights-state"><span className={`admin-project-badge is-${project?.artwork?.rightsStatus === "approved" ? "published" : "draft"}`}>Quyền: {project?.artwork?.rightsStatus === "approved" ? "Đã xác nhận" : "Chưa xác minh"}</span>{project?.artwork?.rightsApprovedAt && <small>Được ghi nhận bởi {project.artwork.rightsApprovedByLabel ?? "admin"} · {formatDate(project.artwork.rightsApprovedAt)}</small>}{project?.artwork?.rightsStatus !== "approved" && project && <div className="admin-rights-confirm"><label className="admin-project-checkbox"><input checked={rightsConfirmed} onChange={(event) => setRightsConfirmed(event.target.checked)} type="checkbox" /> Tôi xác nhận đã kiểm tra và có quyền công bố artwork này.</label><button className="admin-button admin-button--secondary" disabled={busy || !rightsConfirmed} onClick={() => void lifecycle("rights-approval")} type="button">Xác nhận quyền công bố</button></div>}</div>
        </section>}

        <section className="admin-project-panel"><div className="admin-project-panel__heading"><span>{itemType === "product" ? "05" : "04"}</span><div><h3>Ảnh bìa & gallery</h3><p>Tải ảnh qua upload intent ngắn hạn; file được xác minh trước khi tạo media.</p></div></div>
          <div className="admin-media-upload"><label>Chọn ảnh<input accept="image/jpeg,image/png,image/webp" type="file" onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)} /></label><label>Alt text tiếng Việt<input maxLength={300} required value={uploadAlt} onChange={(event) => setUploadAlt(event.target.value)} placeholder="Tự mô tả nội dung ảnh trước khi tải" /></label><button className="admin-button admin-button--secondary" disabled={busy || !uploadFile || !uploadAlt.trim()} onClick={() => void uploadSelected()} type="button">{busy ? "Đang tải…" : "Tải và xác minh ảnh"}</button></div>
          <div className="admin-media-grid">
            {media.length === 0 && <p>Chưa có ảnh trong gallery.</p>}
            {media.map((item, index) => <article className="admin-media-card" key={item.assetId}>
              <img src={item.url} alt={item.translations.vi.altText} loading="lazy" />
              <div className="admin-media-card__top"><label><input type="radio" name="cover-asset" checked={coverAssetId === item.assetId} onChange={() => setCoverAssetId(item.assetId)} /> Ảnh bìa</label><div><button aria-label="Đưa ảnh lên trước" disabled={index === 0} onClick={() => moveMedia(index, -1)} type="button">↑</button><button aria-label="Đưa ảnh xuống sau" disabled={index === media.length - 1} onClick={() => moveMedia(index, 1)} type="button">↓</button><button aria-label="Gỡ ảnh khỏi gallery" onClick={() => { setMedia((current) => current.filter((entry) => entry.assetId !== item.assetId)); if (coverAssetId === item.assetId) setCoverAssetId(""); }} type="button">×</button></div></div>
              <label>Alt text VI<input value={item.translations.vi.altText} onChange={(event) => setMedia((current) => current.map((entry) => entry.assetId === item.assetId ? { ...entry, translations: { ...entry.translations, vi: { ...entry.translations.vi, altText: event.target.value } } } : entry))} /></label>
              <label>Alt text EN<input value={item.translations.en?.altText ?? ""} onChange={(event) => setMedia((current) => current.map((entry) => entry.assetId === item.assetId ? { ...entry, translations: { ...entry.translations, en: { altText: event.target.value, caption: entry.translations.en?.caption ?? null } } } : entry))} /></label>
              <label>Caption VI<input value={item.translations.vi.caption ?? ""} onChange={(event) => setMedia((current) => current.map((entry) => entry.assetId === item.assetId ? { ...entry, translations: { ...entry.translations, vi: { ...entry.translations.vi, caption: event.target.value || null } } } : entry))} /></label>
              <label>Caption EN<input value={item.translations.en?.caption ?? ""} onChange={(event) => setMedia((current) => current.map((entry) => entry.assetId === item.assetId ? { ...entry, translations: { ...entry.translations, en: { altText: entry.translations.en?.altText ?? "", caption: event.target.value || null } } } : entry))} /></label>
              <button className="admin-media-card__alt-save" disabled={busy} onClick={() => void updateAlt(item)} type="button">Lưu alt VI/EN</button>
            </article>)}
          </div>
          {project && <button className="admin-button admin-button--secondary" disabled={busy} onClick={() => void saveGallery(project)} type="button">Lưu thứ tự, cover & caption</button>}
          {!project && media.length > 0 && <p className="admin-form-help">Lưu draft trước để gắn cover và gallery vào mục mới.</p>}
        </section>

        <div className="admin-project-editor__footer"><Link href="/admin/projects">Hủy</Link><button className="admin-button admin-button--primary" disabled={busy} type="submit">{busy ? "Đang lưu…" : project ? "Lưu thay đổi" : "Tạo bản nháp"}</button></div>
      </form>

      {project && <section className="admin-project-panel admin-project-lifecycle"><div className="admin-project-panel__heading"><span>↗</span><div><h3>Trạng thái xuất bản</h3><p>Publish kiểm tra nội dung, ảnh và xác nhận quyền ở phía database.</p></div></div>
        <div className="admin-project-editor__actions">
          {project.status === "published" ? <button className="admin-button admin-button--secondary" disabled={busy} onClick={() => void lifecycle("unpublish")} type="button">Gỡ xuất bản</button> : <button className="admin-button admin-button--primary" disabled={busy || (project.itemType === "product" && project.artwork?.rightsStatus !== "approved")} onClick={() => void lifecycle("publish")} type="button">Xuất bản</button>}
          <button className="admin-button admin-button--danger" disabled={busy || project.status === "archived"} onClick={() => void lifecycle("archive")} type="button">Lưu trữ</button>
          {project.status === "published" && <Link href={`/projects/${project.slug}`} target="_blank">Xem trang public ↗</Link>}
        </div>
        {project.itemType === "product" && project.artwork?.rightsStatus !== "approved" && <p className="admin-form-help">Hãy xác nhận quyền công bố riêng trước khi xuất bản.</p>}
      </section>}
    </section>
  );
}
