import Link from "next/link";
import { PortfolioNavigation } from "@/components/navigation/PortfolioNavigation";

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  return (
    <>
      <a className="skip-link" href="#main-content">Bỏ qua đến nội dung</a>
      <header className={overlay ? "site-header site-header--overlay" : "site-header"}>
        <div className="site-header__inner">
          <Link className="site-signature" href="/" aria-label="gigi — trang chủ">
            <span className="site-signature__name">gi<em>gi</em></span>
          </Link>
          <div className="site-header__nav">
            <PortfolioNavigation />
          </div>
        </div>
      </header>
    </>
  );
}
