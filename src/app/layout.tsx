import type { Metadata } from "next";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource/allura/index.css";
import { PortfolioIntro } from "@/components/layout/PortfolioIntro";
import { SmoothWheelScroll } from "@/components/effects/SmoothWheelScroll";
import { getPortfolioContent } from "@/features/portfolio/data/portfolio";
import "@/features/portfolio/components/visual/Lanyard.css";
import "lenis/dist/lenis.css";
import "./globals.css";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getPortfolioContent();
  const profile = content.profile;
  const title = profile.seoTitle || (profile.displayName === "Tên của bạn"
    ? "Portfolio cá nhân"
    : profile.displayName + " — Portfolio");
  const description = profile.seoDescription || profile.introduction || "Portfolio cá nhân: hồ sơ năng lực, kinh nghiệm và các dự án được chọn lọc.";

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    openGraph: { title, description, type: "website" },
    robots: { index: true, follow: true }
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <SmoothWheelScroll />
        <PortfolioIntro />
        {children}
      </body>
    </html>
  );
}
