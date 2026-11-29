import type { NextConfig } from "next";

// cacheComponents is intentionally left off: the 404 page reads request headers,
// and we want it rendered in one pass so the document always returns HTTP 404
// (never a streamed 200).
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The event's rule is that a missing URL answers 404, never a redirect. By default
  // Next.js turns "/ghost/" into a 308 redirect to "/ghost" first, so a strict
  // `curl -I` on a trailing-slash URL would not see a 404. This serves both forms
  // directly; real pages like "/parcels/" still return 200.
  skipTrailingSlashRedirect: true,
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
