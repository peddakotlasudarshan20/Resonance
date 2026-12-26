import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR ?? "";
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "";
const dev = process.env.NODE_ENV === "development";

// Static pages cannot carry a per-request nonce, so inline scripts stay allowed; every other source is listed.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://apis.google.com https://www.google.com https://www.gstatic.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com",
  "font-src 'self'",
  `connect-src 'self' ${api} https://*.googleapis.com https://www.google.com ${emulator}${dev ? " ws:" : ""}`,
  `frame-src https://www.google.com ${authDomain && `https://${authDomain}`} ${emulator}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ").replace(/\s+/g, " ");

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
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
        // Google sign-in opens a popup that has to report back.
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      ],
    }];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
