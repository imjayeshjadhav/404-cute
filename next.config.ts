import type { NextConfig } from "next";

// cacheComponents is intentionally left off: the 404 page reads request headers,
// and we want it rendered in one pass so the document always returns HTTP 404
// (never a streamed 200).
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The postcard route reads its font files from disk; make sure they ship with it.
  outputFileTracingIncludes: {
    "/api/postcard": ["./app/api/postcard/fonts/**/*"],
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
