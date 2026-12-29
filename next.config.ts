import type { NextConfig } from "next";

// The page that runs untrusted code. `sandbox allow-scripts` gives it an opaque
// origin even if somebody opens it directly, and `default-src 'none'` removes
// the network. Workers it starts from blob: URLs inherit this policy.
const runnerCsp = [
  "sandbox allow-scripts",
  "default-src 'none'",
  // The last part lets Python and SQL (WebAssembly) start. It does not allow eval.
  "script-src 'self' blob: 'wasm-unsafe-eval'",
  "worker-src blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

// The page that shows a frontend answer. Its scripts and styles are inline, so
// they are allowed, but it has no network either. Forms may fire their events
// and still cannot send anything.
const previewCsp = [
  "sandbox allow-scripts allow-forms",
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "media-src data: blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Browser tests build into their own folder, next to a running dev server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  turbopack: {
    root: __dirname,
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          // A preview must not be able to replace itself with another website.
          { key: "Content-Security-Policy", value: "frame-src 'self'; object-src 'none'; base-uri 'self'" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        ],
      },
      {
        source: "/runner/:path*",
        headers: [
          { key: "Content-Security-Policy", value: runnerCsp },
          // The sandboxed page has a null origin, so its own script is a
          // cross-origin load.
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
      {
        source: "/runner/web.html",
        headers: [{ key: "Content-Security-Policy", value: previewCsp }],
      },
      {
        // The folder name holds the version, so these files never change.
        source: "/runtime/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
