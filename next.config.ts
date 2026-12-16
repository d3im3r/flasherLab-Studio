import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingExcludes: {
    "/api/compile": ["./public/firmwares/**", "./.cache/**", "./.data/**"],
    "/api/ota": ["./public/firmwares/**", "./.cache/**", "./.data/**"],
    "/api/auth/[...all]": ["./public/firmwares/**", "./.cache/**"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
