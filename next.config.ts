import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live shop data, so routes render per request (see src/app/layout.tsx).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
