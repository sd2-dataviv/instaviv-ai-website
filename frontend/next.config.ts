import type { NextConfig } from "next";
import { defaultLocale, locales } from "./src/i18n/config";

const developing = process.env.NODE_ENV === "development";

/**
 * In development `/api/*` goes on to the API, so that both share one address. The production image
 * is built without `API_URL`, so Nginx is the only way to the API (ADR-0005).
 */
const apiUrl = process.env.API_URL ?? (developing ? "http://127.0.0.1:8000" : undefined);

/**
 * Policy for the public pages (ADR-0004). They are built once, so their inline scripts cannot carry
 * a nonce. A new marketing tag needs its address here. The team page has its own, stricter policy
 * in `src/proxy.ts`.
 *
 * Google's guide also names `*.google.com`. That is too much: anybody can have a form or a script
 * there, and what visitors type could be sent to it.
 */
const googleTags = "https://www.googletagmanager.com";
const googleAnalytics = [
  "https://*.google-analytics.com",
  "https://analytics.google.com",
  "https://*.analytics.google.com",
  "https://www.google.com",
].join(" ");
const developerTools = developing ? " 'unsafe-eval'" : "";
const publicPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${googleTags}${developerTools}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${googleTags} ${googleAnalytics}`,
  `connect-src 'self' ${googleTags} ${googleAnalytics}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  experimental: {
    // Unknown addresses get a complete page with status 404 (ADR-0003).
    globalNotFound: true,
    // After a look at /hi, Next.js would take every address of one word for a language and ask for
    // the wrong part of /faq, /enroll and so on in advance, which fails (ADR-0003).
    optimisticRouting: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/:path((?!team(?:/|$)).*)",
        headers: [{ key: "Content-Security-Policy", value: publicPolicy }],
      },
    ];
  },
  // English has no prefix, so every page has exactly one address (ADR-0003).
  async redirects() {
    return [
      { source: `/${defaultLocale}`, destination: "/", permanent: true },
      { source: `/${defaultLocale}/:path*`, destination: "/:path*", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        ...(apiUrl ? [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }] : []),
        { source: "/", destination: `/${defaultLocale}` },
        {
          source: `/:path((?!(?:${locales.join("|")})(?:/|$)).*)`,
          destination: `/${defaultLocale}/:path`,
        },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
