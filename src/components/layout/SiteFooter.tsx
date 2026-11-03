import Link from "next/link";
import type { PortfolioProfile } from "@/features/portfolio/model";
import { copy } from "@/features/portfolio/content/copy";
import { site } from "@/features/portfolio/content/site";

/**
 * The Home page passes the profile it already loaded so footer branding can
 * never drift from the header/hero. Pages without a loaded profile keep the
 * static fallback.
 */
export function SiteFooter({ profile }: { profile?: PortfolioProfile }) {
  const displayName = profile?.displayName ?? site.profile.displayName;
  const brand = displayName === "Tên của bạn" ? copy.brand : displayName;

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
