import type { Metadata } from "next";
import { site } from "@/content/site";
import "./globals.css";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: `${site.name} — ${site.role}`,
  description: site.intro,
  openGraph: { title: `${site.name} — Portfolio`, description: site.intro, type: "website" },
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
