import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
// Only for App Check, which is off until a site key is set.
const check = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ? "https://www.google.com https://www.gstatic.com https://*.googleapis.com" : "";
const dev = process.env.NODE_ENV === "development";

// Static pages cannot carry a per-request nonce, so inline scripts stay allowed; every other source is listed.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${check}${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self' ${api} ${supabase} ${check}${dev ? " ws:" : ""}`,
  check ? "frame-src https://www.google.com" : "frame-src 'none'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ").replace(/\s+/g, " ");

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  // The browser tests build beside the normal one instead of over it.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      ],
    }];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
