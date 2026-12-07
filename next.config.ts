import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Shared scenario links used to point at "/". The dashboard now lives at /dashboard; keep old links working.
  async redirects() {
    return [
      { source: "/", has: [{ type: "query", key: "v" }], destination: "/dashboard", permanent: false },
      { source: "/", has: [{ type: "query", key: "preset" }], destination: "/dashboard", permanent: false },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
