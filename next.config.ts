import type { NextConfig } from "next";

const rawAssetPrefix =
  process.env.NEXT_PUBLIC_PUBLIC_ASSET_PREFIX?.trim()
  || process.env.NEXT_PUBLIC_ASSET_PREFIX?.trim()
  || process.env.PUBLIC_ASSET_PREFIX?.trim()
  || process.env.ASSET_PREFIX?.trim()
  || "";
const assetPrefix = rawAssetPrefix.replace(/\/+$/, "");
const assetPrefixUrl = assetPrefix ? new URL(assetPrefix) : null;
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
];
const immutableAssetCacheHeaders = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];
const imageCacheHeaders = [
  { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  compress: true,
  assetPrefix: process.env.NODE_ENV === "development" || !assetPrefix
    ? undefined
    : assetPrefix,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: assetPrefixUrl
      ? [
          {
            protocol: assetPrefixUrl.protocol.replace(":", "") as "http" | "https",
            hostname: assetPrefixUrl.hostname,
            port: assetPrefixUrl.port,
            pathname: "/**",
          },
        ]
      : undefined,
  },
  async redirects() {
    return [
      {
        source: "/index",
        destination: "/home",
        permanent: true,
      },
      {
        source: "/home/index",
        destination: "/home",
        permanent: true,
      },
      {
        source: "/home/",
        destination: "/home",
        permanent: true,
      },
      {
        source: "/about/",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/contact/",
        destination: "/contact",
        permanent: true,
      },
      {
        source: "/features/",
        destination: "/features/deployment-features",
        permanent: true,
      },
      {
        source: "/features/deployment-features/",
        destination: "/features/deployment-features",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.a8s.cambostack.app",
          },
        ],
        destination: "https://a8s.cambostack.app/:path*",
        permanent: true,
        basePath: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/_next/static/:path*",
        headers: immutableAssetCacheHeaders,
      },
      {
        source: "/logo/:path*",
        headers: immutableAssetCacheHeaders,
      },
      {
        source: "/deploy_icon/:path*",
        headers: immutableAssetCacheHeaders,
      },
      {
        source: "/how_it_work/:path*",
        headers: immutableAssetCacheHeaders,
      },
      {
        source: "/feature/:path*",
        headers: imageCacheHeaders,
      },
      {
        source: "/members/:path*",
        headers: imageCacheHeaders,
      },
      {
        source: "/mentors/:path*",
        headers: imageCacheHeaders,
      },
      {
        source: "/mascot/:path*",
        headers: imageCacheHeaders,
      },
    ];
  },
};

export default nextConfig;
