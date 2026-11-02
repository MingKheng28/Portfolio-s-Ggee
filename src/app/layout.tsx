import type { Metadata } from "next";
import { Allura, Manrope, Newsreader } from "next/font/google";
import { PortfolioIntro } from "@/components/layout/PortfolioIntro";
import { getPortfolioContent } from "@/features/portfolio/data/portfolio";
import "@/features/portfolio/components/visual/Lanyard.css";
import "./globals.css";

const displayFont = Newsreader({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap"
});

const bodyFont = Manrope({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap"
});

const signatureFont = Allura({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-signature",
  display: "swap"
});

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
    <html
      lang="vi"
      className={`${displayFont.variable} ${bodyFont.variable} ${signatureFont.variable}`}
    >
      <body>
        <PortfolioIntro />
        {children}
      </body>
    </html>
  );
}
