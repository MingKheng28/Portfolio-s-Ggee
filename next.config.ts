import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allows an isolated local preview build without colliding with other dev servers.
  distDir: process.env.PORTFOLIO_DIST_DIR || ".next"
};

export default nextConfig;
