import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { hostname: "picsum.photos" },
      // Product photos in Supabase Storage (lib/storage.ts).
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  serverExternalPackages: ["@electric-sql/pglite"],
  // The floating "N" dev-tools button covers the admin sidebar. Errors still show in dev.
  devIndicators: false,
  // Product photo uploads from admin (4MB limit in lib/catalog.ts, plus form overhead).
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
