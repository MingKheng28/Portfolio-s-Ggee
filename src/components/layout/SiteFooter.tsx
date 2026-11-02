import Link from "next/link";
import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";

export function SiteFooter() {
  const brand = site.profile.displayName === "Tên của bạn"
    ? copy.brand
    : site.profile.displayName;

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <Link className="site-brand site-brand--footer" href="/">
          <span className="site-brand__mark" aria-hidden="true">P</span>
          <span>{brand}</span>
        </Link>
        <p>© {new Date().getFullYear()} {brand}</p>
        <Link className="back-to-top" href="/#top">Lên đầu trang ↑</Link>
      </div>
    </footer>
  );
}
