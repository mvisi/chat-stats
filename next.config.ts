import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";
const basePath = isProduction ? "/chat-stats" : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    // Busts the cache for the prebuilt worker script on every deploy.
    NEXT_PUBLIC_BUILD_ID: process.env.GITHUB_SHA?.slice(0, 8) ?? String(Date.now()),
  },
};

export default nextConfig;
