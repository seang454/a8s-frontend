import type { Metadata } from "next";

const CORE_BRAND_NAME = "Autonomous";
const BRAND_NAME = "Autonomous ISTAD";
const PRODUCT_NAME = "A8S";
const SITE_NAME = `${CORE_BRAND_NAME} ${PRODUCT_NAME}`;
const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL?.trim()
  || process.env.SITE_URL?.trim()
  || "https://autonomous-istad.com";
const SITE_URL = new URL(SITE_ORIGIN);
const DEFAULT_TITLE = `${PRODUCT_NAME} by ${BRAND_NAME}`;
const DEFAULT_DESCRIPTION =
  `Autonomous builds ${PRODUCT_NAME}, a deployment automation platform that helps teams build, deploy, monitor, and manage production with GitOps workflows and production-grade release tooling.`;
const DEFAULT_SOCIAL_IMAGE = "/logo/a8s-opengraph.png";
const DEFAULT_SOCIAL_IMAGE_WIDTH = 1731;
const DEFAULT_SOCIAL_IMAGE_HEIGHT = 909;
const DEFAULT_SOCIAL_IMAGE_ALT = "A8S deployment automation platform";
const BRAND_SEARCH_TERMS = [
  "Autonomous",
  "Autonomous ISTAD",
  "ISTAD Autonomous",
  "A8S",
  "A8S ISTAD",
  "ISTAD A8S",
  "Autonomous A8S",
  "A8S Autonomous",
  "Autonomous deployment platform",
  "A8S deployment platform",
] as const;
const DEFAULT_KEYWORDS = [
  ...BRAND_SEARCH_TERMS,
  "DevOps automation",
  "deployment platform",
  "GitOps",
  "Kubernetes deployment",
  "CI/CD",
  "release automation",
  "cloud-native delivery",
] as const;

type SeoPageConfig = {
  title: string,
  description: string,
  path: `/${string}`,
  keywords?: string[],
  type?: "website" | "article",
};

function buildFullTitle(title: string) {
  return `${title} | ${BRAND_NAME}`;
}

function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  type = "website",
}: SeoPageConfig): Metadata {
  const fullTitle = buildFullTitle(title);

  return {
    title,
    description,
    keywords: [...DEFAULT_KEYWORDS, ...keywords],
    alternates: {
      canonical: path,
    },
    openGraph: {
      type,
      url: path,
      title: fullTitle,
      description,
      siteName: BRAND_NAME,
      locale: "en_US",
      images: [
        {
          url: DEFAULT_SOCIAL_IMAGE,
          width: DEFAULT_SOCIAL_IMAGE_WIDTH,
          height: DEFAULT_SOCIAL_IMAGE_HEIGHT,
          alt: DEFAULT_SOCIAL_IMAGE_ALT,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [DEFAULT_SOCIAL_IMAGE],
    },
  };
}

function getBaseMetadata(): Metadata {
  const googleVerification =
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim()
    || process.env.GOOGLE_SITE_VERIFICATION?.trim();

  return {
    metadataBase: SITE_URL,
    title: {
      default: buildFullTitle(DEFAULT_TITLE),
      template: `%s | ${SITE_NAME}`,
    },
    description: DEFAULT_DESCRIPTION,
    applicationName: SITE_NAME,
    authors: [{ name: BRAND_NAME }],
    creator: BRAND_NAME,
    publisher: BRAND_NAME,
    category: "technology",
    referrer: "origin-when-cross-origin",
    keywords: [...DEFAULT_KEYWORDS],
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      url: "/home",
      title: buildFullTitle(DEFAULT_TITLE),
      description: DEFAULT_DESCRIPTION,
      siteName: BRAND_NAME,
      locale: "en_US",
      images: [
        {
          url: DEFAULT_SOCIAL_IMAGE,
          width: DEFAULT_SOCIAL_IMAGE_WIDTH,
          height: DEFAULT_SOCIAL_IMAGE_HEIGHT,
          alt: DEFAULT_SOCIAL_IMAGE_ALT,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: buildFullTitle(DEFAULT_TITLE),
      description: DEFAULT_DESCRIPTION,
      images: [DEFAULT_SOCIAL_IMAGE],
    },
    verification: googleVerification
      ? {
          google: googleVerification,
        }
      : undefined,
  };
}

function getOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    alternateName: SITE_NAME,
    url: SITE_URL.origin,
    logo: new URL("/logo/a8s-logo.png", SITE_URL).toString(),
    email: "autonomous.istad@gmail.com",
    telephone: "+85512740222",
    description: DEFAULT_DESCRIPTION,
    keywords: BRAND_SEARCH_TERMS.join(", "),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Phnom Penh",
      addressCountry: "Cambodia",
      streetAddress: "Street 273",
    },
  };
}

function getWebsiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: BRAND_NAME,
    url: SITE_URL.origin,
    description: DEFAULT_DESCRIPTION,
    keywords: BRAND_SEARCH_TERMS.join(", "),
    inLanguage: ["en", "km"],
  };
}

export {
  BRAND_SEARCH_TERMS,
  buildPageMetadata,
  BRAND_NAME,
  CORE_BRAND_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_TITLE,
  getBaseMetadata,
  getOrganizationSchema,
  getWebsiteSchema,
  PRODUCT_NAME,
  SITE_NAME,
  SITE_ORIGIN,
  SITE_URL,
};
