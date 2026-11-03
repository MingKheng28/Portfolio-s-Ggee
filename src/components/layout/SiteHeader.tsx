import Link from "next/link";
import { PortfolioNavigation } from "@/components/navigation/PortfolioNavigation";
import { getHomeViewConfig } from "@/features/home/server/home-config";

export async function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { navigation } = await getHomeViewConfig();

  return (
    <>
      <a className="skip-link" href="#main-content">Bỏ qua đến nội dung</a>
      <header className={overlay ? "site-header site-header--overlay" : "site-header"}>
        <div className="site-header__inner">
          <Link className="site-signature" href="/" aria-label="gigi — trang chủ">
            <span className="site-signature__name">gi<em>gi</em></span>
          </Link>
          <div className="site-header__nav">
            <PortfolioNavigation items={navigation} />
          </div>
        </div>
      </header>
    </>
  );
}
