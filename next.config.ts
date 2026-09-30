import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { remotePatterns: [{ hostname: "picsum.photos" }] },
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
