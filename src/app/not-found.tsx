import Link from "next/link";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="not-found">
        <p className="eyebrow">404 · Không tìm thấy trang</p>
        <h1>Trang này không tồn tại.</h1>
        <Link className="button button--dark" href="/">Về trang chủ</Link>
      </main>
      <SiteFooter />
    </>
  );
}
