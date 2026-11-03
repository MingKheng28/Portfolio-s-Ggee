"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  adminHomeSectionsOrder,
  defaultHomeSections,
  defaultNavigation,
  describeNavTarget,
  maxNavigationItems,
  navRouteAllowlist,
  navTargetableSections,
  pinnedHomeSections,
  type HomeSectionConfig,
  type NavigationItemConfig
} from "@/features/home/config";
import { homeSectionEditorHrefs, homeSectionMeta } from "@/features/admin/admin-nav";

type SectionSummary = { total: number; publicCount: number };

type HomeConfigPayload = {
  source: "database" | "defaults";
  message?: string;
  sectionsUpdatedAt: string | null;
  navigationUpdatedAt: string | null;
  sections: Array<HomeSectionConfig & { updatedAt?: string }>;
  navigation: Array<NavigationItemConfig & { updatedAt?: string }>;
  summaries: Partial<Record<string, SectionSummary>>;
};

type FieldErrors = Record<string, string[]>;

const sectionSummaryKeys: Partial<Record<string, string>> = {
  projects: "projects",
  capabilities: "capabilities",
  services: "services",
  process: "process",
  experience: "experience",
  certificates: "certificates",
  faq: "faq",
  contact: "social-links"
};

const sectionTargetOptions = navTargetableSections.map((key) => ({ value: key, label: describeNavTarget("section", key) }));
const routeTargetOptions = navRouteAllowlist.map((value) => ({ value, label: describeNavTarget("route", value) }));

function ErrorList({ errors }: { errors: FieldErrors }) {
  const messages = Object.entries(errors);
  if (messages.length === 0) return null;
  return (
    <div className="admin-form-error" role="alert">
      <strong>Dữ liệu chưa hợp lệ.</strong>
      <ul>{messages.map(([field, list]) => <li key={field}>{list.join(" ")}</li>)}</ul>
    </div>
  );
}

export function AdminHomeFlow() {
  const router = useRouter();
  const [config, setConfig] = useState<HomeConfigPayload | null>(null);
  const [navigation, setNavigation] = useState<NavigationItemConfig[]>([]);
  const [sections, setSections] = useState<HomeSectionConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingNav, setSavingNav] = useState(false);
  const [savingSections, setSavingSections] = useState(false);
  const [navError, setNavError] = useState("");
  const [navFields, setNavFields] = useState<FieldErrors>({});
  const [navNotice, setNavNotice] = useState("");
  const [sectionError, setSectionError] = useState("");
  const [sectionNotice, setSectionNotice] = useState("");
  const [staleNav, setStaleNav] = useState(false);
  const [staleSections, setStaleSections] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch("/api/admin/home-config", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message ?? "Không tải được cấu hình Home.");
      const data = payload.data as HomeConfigPayload;
      setConfig(data);
      setNavigation(data.navigation.length > 0 ? data.navigation.map(({ updatedAt: _updatedAt, ...item }) => item) : [...defaultNavigation]);
      setSections(data.sections.length > 0 ? data.sections.map(({ updatedAt: _updatedAt, ...item }) => item) : [...defaultHomeSections]);
      setStaleNav(false);
      setStaleSections(false);
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Không tải được cấu hình Home.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function moveNavigation(index: number, direction: -1 | 1) {
    setNavNotice("");
    setNavigation((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function moveSection(key: string, direction: -1 | 1) {
    setSectionNotice("");
    setSections((current) => {
      const displayOrder = adminHomeSectionsOrder(current);
      const index = displayOrder.findIndex((section) => section.key === key);
      const target = index + direction;
      // hero stays the opening, contact stays the closing of the story.
      if (index < 1 || target < 1 || target > displayOrder.length - 2) return current;
      const next = [...displayOrder];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((section, order) => ({ ...section, sortOrder: order }));
    });
  }

  async function saveNavigation() {
    setSavingNav(true);
    setNavError("");
    setNavFields({});
    setNavNotice("");
    try {
      const response = await fetch("/api/admin/home-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          navigation: navigation.map((item, sortOrder) => ({ ...item, sortOrder })),
          expectedNavigationUpdatedAt: config?.navigationUpdatedAt ?? undefined
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (payload.error?.code === "STALE_WRITE") setStaleNav(true);
        if (payload.error?.fields) setNavFields(payload.error.fields);
        throw new Error(payload.error?.message ?? "Không lưu được menu.");
      }
      const data = payload.data as HomeConfigPayload;
      setConfig(data);
      setNavigation(data.navigation.map(({ updatedAt: _updatedAt, ...item }) => item));
      setNavNotice("Đã lưu menu header. Trang Home sẽ dùng menu này.");
      router.refresh();
    } catch (cause) {
      setNavError(cause instanceof Error ? cause.message : "Không lưu được menu.");
    } finally {
      setSavingNav(false);
    }
  }

  async function saveSections() {
    setSavingSections(true);
    setSectionError("");
    setSectionNotice("");
    try {
      const displayOrder = adminHomeSectionsOrder(sections);
      const response = await fetch("/api/admin/home-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: displayOrder.map((section, sortOrder) => ({ ...section, sortOrder })),
          expectedSectionsUpdatedAt: config?.sectionsUpdatedAt ?? undefined
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (payload.error?.code === "STALE_WRITE") setStaleSections(true);
        throw new Error(payload.error?.message ?? "Không lưu được thứ tự section.");
      }
      const data = payload.data as HomeConfigPayload;
      setConfig(data);
      setSections(data.sections.map(({ updatedAt: _updatedAt, ...item }) => item));
      setSectionNotice("Đã lưu thứ tự và trạng thái hiển thị của Home.");
      router.refresh();
    } catch (cause) {
      setSectionError(cause instanceof Error ? cause.message : "Không lưu được thứ tự section.");
    } finally {
      setSavingSections(false);
    }
  }

  const displayOrder = adminHomeSectionsOrder(sections);

  return (
    <>
      <div className="admin-page-heading admin-page-heading--compact">
        <div>
          <p className="admin-kicker">TRANG CHỦ</p>
          <h1>Dòng chảy Home.</h1>
          <p>Xem tổng thể các phần trên trang Home, sắp xếp thứ tự và mở đúng editor cho từng section.</p>
        </div>
      </div>

      {loading && <p className="admin-muted" aria-live="polite">Đang tải cấu hình…</p>}
      {loadError && (
        <div className="admin-form-error" role="alert">
          {loadError} <button className="admin-button admin-button--quiet" onClick={() => void load()} type="button">Thử lại</button>
        </div>
      )}
      {config?.source === "defaults" && config.message && (
        <div className="admin-setup-callout" role="status">
          <span className="admin-setup-callout__icon" aria-hidden="true">!</span>
          <div><strong>Chưa đọc được cấu hình từ database</strong><p>{config.message} Các thay đổi sẽ chưa được lưu cho đến khi database sẵn sàng.</p></div>
          <code>home-config</code>
        </div>
      )}

      {!loading && !loadError && (
        <>
          <section className="admin-panel admin-config-panel" aria-labelledby="home-menu-title">
            <div className="admin-panel__heading">
              <div><p className="admin-kicker">MENU HEADER</p><h2 id="home-menu-title">Menu điều hướng công khai</h2></div>
              <span className="admin-count">{navigation.length}</span>
            </div>
            <p className="admin-config-panel__note">Nhãn và đích đến của menu trên header portfolio. Đích section chỉ chọn được khi section đó đang bật; route nội bộ giới hạn trong danh sách cho phép.</p>
            <ul className="admin-config-list">
              {navigation.map((item, index) => (
                <li className="admin-config-row" key={index}>
                  <span className="admin-config-row__order" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <label className="admin-config-row__field">Nhãn
                    <input
                      maxLength={60}
                      onChange={(event) => setNavigation((current) => current.map((entry, i) => i === index ? { ...entry, label: event.target.value } : entry))}
                      value={item.label}
                    />
                  </label>
                  <label className="admin-config-row__field">Đích đến
                    <select
                      onChange={(event) => {
                        const [targetType, targetValue] = event.target.value.split(":");
                        setNavigation((current) => current.map((entry, i) => i === index ? { ...entry, targetType: targetType as NavigationItemConfig["targetType"], targetValue } : entry));
                      }}
                      value={`${item.targetType}:${item.targetValue}`}
                    >
                      <optgroup label="Section trên Home">
                        {sectionTargetOptions.map((option) => <option key={option.value} value={`section:${option.value}`}>{option.label}</option>)}
                      </optgroup>
                      <optgroup label="Route nội bộ">
                        {routeTargetOptions.map((option) => <option key={option.value} value={`route:${option.value}`}>{option.label}</option>)}
                      </optgroup>
                    </select>
                  </label>
                  <label className="admin-config-row__check"><input
                    checked={item.isEnabled}
                    onChange={(event) => setNavigation((current) => current.map((entry, i) => i === index ? { ...entry, isEnabled: event.target.checked } : entry))}
                    type="checkbox"
                  /> Hiện</label>
                  <span className="admin-config-row__controls">
                    <button aria-label={`Đưa ${item.label || "mục menu"} lên trên`} disabled={index === 0} onClick={() => moveNavigation(index, -1)} type="button">↑</button>
                    <button aria-label={`Đưa ${item.label || "mục menu"} xuống dưới`} disabled={index === navigation.length - 1} onClick={() => moveNavigation(index, 1)} type="button">↓</button>
                    <button
                      aria-label={`Xóa ${item.label || "mục menu"}`}
                      className="admin-config-row__remove"
                      disabled={navigation.length <= 1}
                      onClick={() => setNavigation((current) => current.filter((_, i) => i !== index))}
                      type="button"
                    >✕</button>
                  </span>
                </li>
              ))}
            </ul>
            {navigation.length < maxNavigationItems && (
              <button
                className="admin-button admin-button--quiet"
                onClick={() => setNavigation((current) => [...current, { key: `item-${current.length + 1}-${Date.now().toString(36)}`, label: "", targetType: "section", targetValue: "hero", sortOrder: current.length, isEnabled: true }])}
                type="button"
              >＋ Thêm mục menu</button>
            )}
            {navError && <ErrorList errors={navFields} />}
            {navError && <p className="admin-form-error" role="alert">{navError}</p>}
            {staleNav && <p className="admin-inline-note">Cấu hình vừa bị sửa ở nơi khác. <button className="admin-button admin-button--quiet" onClick={() => void load()} type="button">Tải lại</button></p>}
            {navNotice && <p className="admin-form-success" role="status">{navNotice}</p>}
            <div className="admin-config-panel__actions">
              <button className="admin-button admin-button--primary" disabled={savingNav || loading} onClick={saveNavigation} type="button">{savingNav ? "Đang lưu…" : "Lưu menu"}</button>
            </div>
          </section>

          <section className="admin-panel admin-config-panel" aria-labelledby="home-sections-title">
            <div className="admin-panel__heading">
              <div><p className="admin-kicker">THỨ TỰ SECTION</p><h2 id="home-sections-title">Các phần trên trang Home</h2></div>
              <span className="admin-count">{displayOrder.length}</span>
            </div>
            <p className="admin-config-panel__note">Hero luôn mở đầu và Liên hệ luôn kết thúc câu chuyện; các phần giữa có thể đổi thứ tự hoặc tắt hiện. Section rỗng hoặc tắt sẽ không còn anchor trên trang.</p>
            <ol className="admin-config-list admin-config-list--sections">
              {displayOrder.map((section, index) => {
                const meta = homeSectionMeta[section.key];
                const editorHref = homeSectionEditorHrefs[section.key];
                const summaryKey = sectionSummaryKeys[section.key];
                const summary = summaryKey ? config?.summaries?.[summaryKey] : undefined;
                const pinned = pinnedHomeSections.has(section.key);
                return (
                  <li className={`admin-config-row admin-config-row--section${section.isEnabled ? "" : " is-disabled"}`} key={section.key}>
                    <span className="admin-config-row__order" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    <div className="admin-config-row__copy">
                      <strong>{meta.name}</strong>
                      <small>{meta.hint}</small>
                      <small className="admin-config-row__data">
                        {summary
                          ? `${summary.publicCount}/${summary.total} mục đang công khai`
                          : section.key === "hero"
                            ? "Hồ sơ, lời dẫn và thẻ Lanyard"
                            : section.key === "about"
                              ? "Tiểu sử từ hồ sơ cá nhân"
                              : "Nội dung giữ ở code (art direction)"}
                      </small>
                    </div>
                    <label className="admin-config-row__check">
                      <input
                        checked={section.isEnabled}
                        disabled={pinned}
                        onChange={(event) => setSections((current) => current.map((entry) => entry.key === section.key ? { ...entry, isEnabled: event.target.checked } : entry))}
                        type="checkbox"
                      /> {pinned ? "Luôn hiển thị" : "Đang hiện"}
                    </label>
                    <span className="admin-config-row__controls">
                      <button
                        aria-label={`Đưa ${meta.name} lên trên`}
                        disabled={index <= 1}
                        onClick={() => moveSection(section.key, -1)}
                        type="button"
                      >↑</button>
                      <button
                        aria-label={`Đưa ${meta.name} xuống dưới`}
                        disabled={index === displayOrder.length - 2 || index >= displayOrder.length - 1}
                        onClick={() => moveSection(section.key, 1)}
                        type="button"
                      >↓</button>
                    </span>
                    {editorHref
                      ? <Link className="admin-button admin-button--outline" href={editorHref}>Chỉnh sửa</Link>
                      : <span className="admin-config-row__codeowned">Giữ ở code</span>}
                  </li>
                );
              })}
            </ol>
            {sectionError && <p className="admin-form-error" role="alert">{sectionError}</p>}
            {staleSections && <p className="admin-inline-note">Cấu hình vừa bị sửa ở nơi khác. <button className="admin-button admin-button--quiet" onClick={() => void load()} type="button">Tải lại</button></p>}
            {sectionNotice && <p className="admin-form-success" role="status">{sectionNotice}</p>}
            <div className="admin-config-panel__actions">
              <button className="admin-button admin-button--primary" disabled={savingSections || loading} onClick={saveSections} type="button">{savingSections ? "Đang lưu…" : "Lưu thứ tự Home"}</button>
              <Link className="admin-text-link" href="/" target="_blank" rel="noreferrer">Mở Home để kiểm tra <span aria-hidden="true">↗</span></Link>
            </div>
          </section>
        </>
      )}
    </>
  );
}
