import type { NextConfig } from "next";

/**
 * Content-Security-Policy. Honest note: script-src and style-src allow
 * 'unsafe-inline' because Next.js writes small inline bootstrap scripts and
 * styles into every page. A nonce-based policy would stop that, but it forces
 * every page to render per request, which would make the real pages
 * uncacheable. Everything else is locked to this site: no third-party
 * scripts, no embedding in frames, no plugins, forms post only to us.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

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
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
