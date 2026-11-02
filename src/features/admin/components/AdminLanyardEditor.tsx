"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { encodeCode128B } from "@/features/portfolio/shared/code128";

type CardDraft = {
  institutionName: string;
  cardLabel: string;
  holderName: string;
  facultyName: string;
  programName: string;
  studentCode: string;
  academicYear: string;
  portraitAssetId: string | null;
  portraitUrl: string;
  logoAssetId: string | null;
  logoUrl: string;
};

type ImageSlot = "portrait" | "logo";

const initialCard: CardDraft = {
  institutionName: "VAN LANG UNIVERSITY",
  cardLabel: "STUDENT CARD",
  holderName: "",
  facultyName: "",
  programName: "",
  studentCode: "",
  academicYear: "",
  portraitAssetId: null,
  portraitUrl: "",
  logoAssetId: null,
  logoUrl: ""
};

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message ?? "Không hoàn thành được yêu cầu.");
  return payload as T;
}

export function AdminLanyardEditor() {
  const [card, setCard] = useState<CardDraft>(initialCard);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<ImageSlot | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const institutionName = card.institutionName.trim() || "VAN LANG UNIVERSITY";
  const usesOfficialLogo = !card.logoUrl && /^VAN LANG(?:\s+UNIVERSITY)?$/i.test(institutionName);
  const barcodePreview = encodeCode128B(card.studentCode);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await requestJson<{ data: CardDraft | null }>("/api/admin/lanyard", { cache: "no-store" });
      setCard(payload.data ? { ...initialCard, ...payload.data } : initialCard);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được thông tin thẻ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function update<K extends keyof CardDraft>(key: K, value: CardDraft[K]) {
    setCard((current) => ({ ...current, [key]: value }));
    setNotice("");
  }

  async function uploadImage(slot: ImageSlot, file: File | undefined) {
    if (!file) return;
    setError("");
    setNotice("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Ảnh chỉ hỗ trợ định dạng JPEG, PNG hoặc WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ảnh thẻ tối đa 5 MB để giữ trang tải nhanh.");
      return;
    }

    setUploading(slot);
    try {
      const altText = slot === "portrait" ? "Ảnh chân dung trên thẻ lanyard" : "Logo trên thẻ lanyard";
      const intent = await requestJson<{ data: { uploadId: string; uploadUrl: string } }>("/api/admin/media/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, byteSize: file.size, altText })
      });
      const upload = await fetch(intent.data.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type, "x-upsert": "false" },
        body: file
      });
      if (!upload.ok) throw new Error("Storage từ chối ảnh. Hãy thử tải lại.");
      const complete = await requestJson<{ data: { assetId: string; url: string } }>("/api/admin/media/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uploadId: intent.data.uploadId })
      });
      setCard((current) => ({
        ...current,
        [slot === "portrait" ? "portraitAssetId" : "logoAssetId"]: complete.data.assetId,
        [slot === "portrait" ? "portraitUrl" : "logoUrl"]: complete.data.url
      }));
      setNotice("Ảnh đã được xác minh. Bấm “Lưu thẻ” để cập nhật trang Home.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được ảnh.");
    } finally {
      setUploading(null);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson("/api/admin/lanyard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName: card.institutionName,
          cardLabel: card.cardLabel,
          holderName: card.holderName,
          facultyName: card.facultyName,
          programName: card.programName,
          studentCode: card.studentCode,
          academicYear: card.academicYear,
          portraitAssetId: card.portraitAssetId,
          logoAssetId: card.logoAssetId
        })
      });
      setNotice("Đã lưu thẻ. Mở hoặc tải lại trang Home để xem thiết kế mới.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không lưu được nội dung thẻ.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-lanyard" aria-label="Chỉnh sửa thẻ lanyard" aria-busy={loading}>
      <form className="admin-panel admin-lanyard__form" onSubmit={save}>
        <div className="admin-panel__heading">
          <div><p className="admin-kicker">THẺ TRÊN TRANG HOME</p><h2>Thông tin mặt thẻ</h2></div>
          <span className="admin-count">01 thẻ</span>
        </div>
        <p className="admin-lanyard__intro">Cập nhật ảnh và nội dung của thẻ đang treo ở đầu trang. Mọi thông tin đã nhập sẽ hiển thị công khai.</p>

        {loading ? <p className="admin-muted">Đang tải nội dung thẻ…</p> : <>
          <div className="admin-lanyard__fields">
            <label>Tên trường / thương hiệu<input maxLength={120} value={card.institutionName} onChange={(event) => update("institutionName", event.target.value)} /></label>
            <label>Loại thẻ<input maxLength={80} value={card.cardLabel} onChange={(event) => update("cardLabel", event.target.value)} /></label>
            <label>Họ và tên<input maxLength={120} value={card.holderName} onChange={(event) => update("holderName", event.target.value)} /></label>
            <label>Khoa<input maxLength={120} value={card.facultyName} onChange={(event) => update("facultyName", event.target.value)} /></label>
            <label>Ngành / chương trình<input maxLength={120} value={card.programName} onChange={(event) => update("programName", event.target.value)} /></label>
            <label>Mã số<input maxLength={40} value={card.studentCode} onChange={(event) => update("studentCode", event.target.value)} /></label>
            <label className="is-wide">Niên khóa<input maxLength={30} value={card.academicYear} onChange={(event) => update("academicYear", event.target.value)} placeholder="Ví dụ: 2022–2026" /></label>
          </div>

          <div className="admin-lanyard__uploads">
            <div className="admin-lanyard__upload">
              <div className="admin-lanyard__image admin-lanyard__image--portrait">
                {card.portraitUrl ? <img src={card.portraitUrl} alt="Ảnh chân dung trên thẻ" /> : <span>Ảnh chân dung</span>}
              </div>
                <div><strong>Ảnh chân dung</strong><p>Ảnh PNG nền trong suốt sẽ nổi trực tiếp trên nền thẻ · JPEG, PNG hoặc WebP, tối đa 5 MB.</p>
                <label className="admin-button admin-button--quiet admin-lanyard__file">{uploading === "portrait" ? "Đang tải ảnh…" : "Chọn ảnh"}<input accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading) || saving} onChange={(event) => { void uploadImage("portrait", event.target.files?.[0]); event.currentTarget.value = ""; }} type="file" /></label>
                {card.portraitAssetId && <button className="admin-lanyard__remove" disabled={Boolean(uploading) || saving} onClick={() => { update("portraitAssetId", null); update("portraitUrl", ""); }} type="button">Gỡ ảnh</button>}
              </div>
            </div>
            <div className="admin-lanyard__upload">
              <div className="admin-lanyard__image admin-lanyard__image--logo">
                {card.logoUrl ? <img src={card.logoUrl} alt="Logo trên thẻ" /> : <span>Logo</span>}
              </div>
              <div><strong>Logo (không bắt buộc)</strong><p>Logo được đặt ở phần đầu thẻ và mặt sau.</p>
                <label className="admin-button admin-button--quiet admin-lanyard__file">{uploading === "logo" ? "Đang tải ảnh…" : "Chọn logo"}<input accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading) || saving} onChange={(event) => { void uploadImage("logo", event.target.files?.[0]); event.currentTarget.value = ""; }} type="file" /></label>
                {card.logoAssetId && <button className="admin-lanyard__remove" disabled={Boolean(uploading) || saving} onClick={() => { update("logoAssetId", null); update("logoUrl", ""); }} type="button">Gỡ logo</button>}
              </div>
            </div>
          </div>

          {error && <p className="admin-form-error" role="alert">{error}</p>}
          {notice && <p className="admin-form-success" role="status">{notice}</p>}
          <div className="admin-resource__actions"><button className="admin-button admin-button--primary" disabled={saving || Boolean(uploading)} type="submit">{saving ? "Đang lưu…" : "Lưu thẻ"}</button></div>
        </>}
      </form>

      <aside className="admin-panel admin-lanyard__preview-panel">
        <div className="admin-panel__heading"><div><p className="admin-kicker">XEM TRƯỚC</p><h2>Mặt trước thẻ</h2></div><span className="admin-count">PREVIEW</span></div>
        <div className="admin-lanyard-preview">
          <div className="admin-lanyard-preview__stripe" aria-hidden="true">
            <svg className="admin-lanyard-preview__barcode" viewBox={`0 0 ${barcodePreview.moduleCount} 60`} preserveAspectRatio="none">
              <rect width={barcodePreview.moduleCount} height="60" fill="#fff" />
              <g fill="#24282d">{barcodePreview.bars.map((bar) => <rect key={bar.x} x={bar.x} width={bar.width} height="60" />)}</g>
            </svg>
          </div>
          <header>
            {usesOfficialLogo ? <svg className="admin-lanyard-preview__lockup" viewBox="0 0 1200 298" aria-hidden="true">
              <defs><filter id="admin-white-mark" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0.18 -1.17 0 1 0" /></filter></defs>
              <image href="/images/van-lang-university-logo.png" width="1200" height="298" preserveAspectRatio="xMidYMid meet" filter="url(#admin-white-mark)" />
            </svg> : <>
              <span className="admin-lanyard-preview__logo">{card.logoUrl ? <img src={card.logoUrl} alt="" /> : "V"}</span>
              <div><strong>{institutionName.replace(/\s+UNIVERSITY$/i, "")}</strong><small>{/\s+UNIVERSITY$/i.test(institutionName) ? "UNIVERSITY" : ""}</small></div>
            </>}
          </header>
          <div className="admin-lanyard-preview__portrait">{card.portraitUrl ? <img src={card.portraitUrl} alt="" /> : <span>ẢNH CHÂN DUNG</span>}</div>
          <p className="admin-lanyard-preview__caption">{card.cardLabel || "STUDENT CARD"}</p>
          <strong className="admin-lanyard-preview__faculty-label">FACULTY OF</strong>
          <strong className="admin-lanyard-preview__faculty">{card.facultyName || "TÊN KHOA"}</strong>
          <div className="admin-lanyard-preview__details"><span><small>HỌ VÀ TÊN</small><strong>{card.holderName || "TÊN CỦA BẠN"}</strong></span><span><small>NGÀNH / CHƯƠNG TRÌNH</small><strong>{card.programName || "NGÀNH"}</strong></span></div>
          <footer><span><small>MÃ SINH VIÊN</small><strong>{card.studentCode || "MÃ SINH VIÊN"}</strong></span><strong>{card.academicYear || "NIÊN KHÓA"}</strong></footer>
        </div>
        <p className="admin-resource__hint">Ảnh tách nền nằm trực tiếp trên nền đỏ; dải cam bên phải hiển thị mã vạch Code 128 theo mã số thẻ.</p>
      </aside>
    </section>
  );
}
