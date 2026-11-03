import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminLanyardEditor } from "@/features/admin/components/AdminLanyardEditor";
import { AdminResourceManager } from "@/features/admin/components/AdminResourceManager";
import { isAdminHomeSectionSlug, type AdminHomeSectionSlug } from "@/features/admin/admin-nav";

export const dynamic = "force-dynamic";

const sectionTitles: Record<AdminHomeSectionSlug, { kicker: string; title: string; description: string }> = {
  hero: {
    kicker: "TRANG CHỦ · HERO",
    title: "Hero & Lanyard.",
    description: "Các trường dưới đây tạo phần mở đầu portfolio: hồ sơ, lời dẫn đầu trang và thẻ Lanyard 3D."
  },
  about: {
    kicker: "TRANG CHỦ · CÂU CHUYỆN",
    title: "Câu chuyện About.",
    description: "Tiểu sử hiển thị trong phần About kể chuyện theo cuộn. Bốn chapter là art direction do code quản lý."
  },
  capabilities: {
    kicker: "TRANG CHỦ · NĂNG LỰC",
    title: "Năng lực.",
    description: "Danh sách kỹ năng hiển thị trong section Năng lực trên Home; chỉ mục đang hiển thị ra công khai."
  },
  services: {
    kicker: "TRANG CHỦ · DỊCH VỤ",
    title: "Dịch vụ.",
    description: "Các gói dịch vụ hiển thị trong section Dịch vụ trên Home."
  },
  process: {
    kicker: "TRANG CHỦ · QUY TRÌNH",
    title: "Quy trình.",
    description: "Các bước quy trình làm việc hiển thị theo thứ tự trên Home."
  },
  experience: {
    kicker: "TRANG CHỦ · KINH NGHIỆM",
    title: "Kinh nghiệm.",
    description: "Hành trình làm việc hiển thị trong section Kinh nghiệm."
  },
  faq: {
    kicker: "TRANG CHỦ · HỎI ĐÁP",
    title: "Câu hỏi thường gặp.",
    description: "Cặp hỏi–đáp hiển thị trước phần liên hệ trên Home."
  },
  contact: {
    kicker: "TRANG CHỦ · LIÊN HỆ",
    title: "Liên hệ.",
    description: "Lời mời liên hệ, email trong hồ sơ và các liên kết mạng xã hội cuối trang Home."
  }
};

function SectionBlock({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="admin-home-section-block">
      <div className="admin-home-section-block__heading">
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
      {children}
    </section>
  );
}

type Props = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { robots: { index: false, follow: false }, title: isAdminHomeSectionSlug(section) ? `${sectionTitles[section].title} — Admin` : "Admin" };
}

export default async function AdminHomeSectionPage({ params }: Props) {
  const { section } = await params;
  if (!isAdminHomeSectionSlug(section)) notFound();
  const titles = sectionTitles[section];

  return (
    <>
      <div className="admin-page-heading admin-page-heading--compact">
        <div>
          <p className="admin-kicker">{titles.kicker}</p>
          <h1>{titles.title}</h1>
          <p>{titles.description}</p>
        </div>
        <Link className="admin-text-link" href="/admin/home">← Dòng chảy Home</Link>
      </div>

      {section === "hero" && (
        <>
          <SectionBlock title="Hồ sơ & lời dẫn" note="Tên hiển thị, headline và giới thiệu ngắn tạo phần mở đầu; trạng thái nhận dự án nằm cạnh CTA.">
            <AdminResourceManager resource="profile" fields={["display_name", "full_name", "headline", "intro", "availability"]} title="Hồ sơ mở đầu" description="Trường hiển thị trên hero portfolio." />
          </SectionBlock>
          <SectionBlock title="Nội dung đầu trang" note="Nhãn nhỏ phía trên tiêu đề, tiêu đề chính, dòng nhấn mạnh và lời giới thiệu dự án (CTA hero trỏ tới #projects).">
            <AdminResourceManager resource="settings" title="Hero copy" description="Nội dung chữ của phần đầu trang." />
          </SectionBlock>
          <SectionBlock title="Thẻ Lanyard" note="Editor và API lanyard hiện có; ảnh đi qua media upload riêng tư, card SVG public giữ nguyên.">
            <AdminLanyardEditor />
          </SectionBlock>
        </>
      )}

      {section === "about" && (
        <SectionBlock title="Tiểu sử" note="Biography từ hồ sơ cá nhân. Bốn chapter, ảnh minh họa và progress của About là art direction do code quản lý — không thuộc phạm vi biên tập.">
          <AdminResourceManager resource="profile" fields={["biography"]} title="Tiểu sử About" description="Văn bản hiển thị trong phần kể chuyện theo cuộn." />
        </SectionBlock>
      )}

      {section === "capabilities" && (
        <SectionBlock title="Kỹ năng" note="Chỉ mục bật “Hiển thị trên trang” mới ra public API và Home.">
          <AdminResourceManager resource="skills" />
        </SectionBlock>
      )}

      {section === "services" && (
        <SectionBlock title="Dịch vụ" note="Thứ tự item theo sort_order; lời dẫn section nằm ở editor Nội dung đầu trang (Hero).">
          <AdminResourceManager resource="services" />
        </SectionBlock>
      )}

      {section === "process" && (
        <SectionBlock title="Quy trình" note="Các bước đánh số theo thứ tự hiển thị.">
          <AdminResourceManager resource="process-steps" />
        </SectionBlock>
      )}

      {section === "experience" && (
        <SectionBlock title="Kinh nghiệm" note="Khoảng thời gian được định dạng từ ngày bắt đầu/kết thúc.">
          <AdminResourceManager resource="experiences" />
        </SectionBlock>
      )}

      {section === "faq" && (
        <SectionBlock title="Hỏi đáp" note="Mỗi mục là một cặp hỏi–đáp gập/mở trên Home.">
          <AdminResourceManager resource="faqs" />
        </SectionBlock>
      )}

      {section === "contact" && (
        <>
          <SectionBlock title="Lời mời liên hệ" note="Câu dẫn trên cùng của section Liên hệ.">
            <AdminResourceManager resource="settings" fields={["contact_intro"]} title="Lời mời liên hệ" description="Câu dẫn đầu section Liên hệ." />
          </SectionBlock>
          <SectionBlock title="Mạng xã hội" note="Các liên kết hiển thị cạnh email trong section Liên hệ.">
            <AdminResourceManager resource="social-links" />
          </SectionBlock>
          <SectionBlock title="Email & tin nhắn" note="Email lấy từ hồ sơ cá nhân; form liên hệ ghi vào hộp thư.">
            <AdminResourceManager resource="profile" fields={["email"]} title="Email liên hệ" description="Email hiển thị trong section Liên hệ." />
            <Link className="admin-text-link" href="/admin/messages">Mở hộp thư liên hệ <span aria-hidden="true">→</span></Link>
          </SectionBlock>
        </>
      )}
    </>
  );
}
