import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";
type ProxyClientMaxBodySize = NonNullable<NonNullable<NextConfig["experimental"]>["proxyClientMaxBodySize"]>;
const proxyClientMaxBodySize = (process.env.NEXT_PROXY_CLIENT_MAX_BODY_SIZE || "200mb") as ProxyClientMaxBodySize;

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
  allowedDevOrigins: [
    "app.seang.shop",
    "ui-internal.seang.shop",
    "*.seang.shop",
    "localhost:9990",
    "127.0.0.1:9990",
  ],

  experimental: {
    proxyClientMaxBodySize,
  },
  transpilePackages: [
    "@patternfly/react-log-viewer",
    "@patternfly/react-core",
    "@patternfly/react-styles",
    "@patternfly/react-icons"
  ],
  reactCompiler: !isDevelopment,
  reactStrictMode: !isDevelopment,
  poweredByHeader: false,
  output: "standalone",
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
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
            value: "www.seang.shop",
          },
        ],
        destination: "https://seang.shop/:path*",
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

