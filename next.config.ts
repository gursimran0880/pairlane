import type { NextConfig } from "next";

// The page that runs untrusted code. `sandbox allow-scripts` gives it an opaque
// origin even if somebody opens it directly, and `default-src 'none'` removes
// the network. Workers it starts from blob: URLs inherit this policy.
const runnerCsp = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'self' blob:",
  "worker-src blob:",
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
    ];
  },
};

export default nextConfig;
