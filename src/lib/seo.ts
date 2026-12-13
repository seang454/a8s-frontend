import type { Metadata } from "next";

const CORE_BRAND_NAME = "Autonomous";
const BRAND_NAME = "Autonomous ISTAD";
const PRODUCT_NAME = "A8S";
const SITE_NAME = `${CORE_BRAND_NAME} ${PRODUCT_NAME}`;
const SEARCH_BRAND_NAME = `${PRODUCT_NAME} ${CORE_BRAND_NAME}`;
const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL?.trim()
  || process.env.SITE_URL?.trim()
  || "https://seang.shop";
const SITE_URL = new URL(SITE_ORIGIN);
const DEFAULT_TITLE = `${PRODUCT_NAME} - ${CORE_BRAND_NAME} Deployment and Monitoring Platform`;
const DEFAULT_DESCRIPTION =
  `${PRODUCT_NAME}, also known as ${CORE_BRAND_NAME}, helps teams deploy, monitor, and manage Kubernetes apps with GitOps workflows.`;
const DEFAULT_SOCIAL_IMAGE = "/logo/a8s-opengraph.jpg";
const DEFAULT_SOCIAL_IMAGE_WIDTH = 1200;
const DEFAULT_SOCIAL_IMAGE_HEIGHT = 630;
const DEFAULT_SOCIAL_IMAGE_ALT = "A8S deployment platform with Start deploying call to action";
const BRAND_SEARCH_TERMS = [
  "A8S",
  "Autonomous",
  "A8S Autonomous",
  "Autonomous A8S",
  "A8S deployment",
  "A8S platform",
  "A8S DevOps",
  "A8S Kubernetes",
  "Autonomous deployment",
  "Autonomous platform",
  "Autonomous DevOps",
  "Autonomous Kubernetes",
  "Autonomous ISTAD",
  "ISTAD Autonomous",
  "A8S ISTAD",
  "ISTAD A8S",
  "Autonomous deployment platform",
  "A8S deployment platform",
] as const;
const DEFAULT_KEYWORDS = [
  ...new Set([
    ...BRAND_SEARCH_TERMS,
  "DevOps automation",
  "deployment platform",
  "GitOps",
  "Kubernetes deployment",
  "CI/CD",
  "release automation",
  "cloud-native delivery",
  ]),
] as const;

type SeoPageConfig = {
  title: string,
  description: string,
  path: `/${string}`,
  keywords?: string[],
  type?: "website" | "article",
};

function buildFullTitle(title: string) {
  return `${title} | ${SEARCH_BRAND_NAME}`;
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
    icons: {
      icon: [
        { url: "/favicon.ico" },
        { url: "/logo/a8s-cloud-logo.png", sizes: "32x32", type: "image/png" },
      ],
      apple: [
        { url: "/logo/a8s-cloud-logo.png", sizes: "180x180", type: "image/png" },
      ],
    },
    alternates: {
      canonical: path,
    },
    openGraph: {
      type,
      url: path,
      title: fullTitle,
      description,
      siteName: PRODUCT_NAME,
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
      template: `%s | ${SEARCH_BRAND_NAME}`,
    },
    description: DEFAULT_DESCRIPTION,
    applicationName: PRODUCT_NAME,
    authors: [{ name: CORE_BRAND_NAME }, { name: BRAND_NAME }],
    creator: CORE_BRAND_NAME,
    publisher: CORE_BRAND_NAME,
    category: "technology",
    referrer: "origin-when-cross-origin",
    keywords: [...DEFAULT_KEYWORDS],
    icons: {
      icon: [
        { url: "/favicon.ico" },
        { url: "/logo/a8s-cloud-logo.png", sizes: "32x32", type: "image/png" },
      ],
      apple: [
        { url: "/logo/a8s-cloud-logo.png", sizes: "180x180", type: "image/png" },
      ],
    },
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
      siteName: PRODUCT_NAME,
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
    name: CORE_BRAND_NAME,
    alternateName: [
      PRODUCT_NAME,
      SITE_NAME,
      SEARCH_BRAND_NAME,
      BRAND_NAME,
      "A8S ISTAD",
      "Autonomous ISTAD",
    ],
    url: SITE_URL.origin,
    logo: new URL("/logo/a8s-cloud-logo.png", SITE_URL).toString(),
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
    name: PRODUCT_NAME,
    alternateName: [
      CORE_BRAND_NAME,
      SITE_NAME,
      SEARCH_BRAND_NAME,
      BRAND_NAME,
      "A8S ISTAD",
      "Autonomous ISTAD",
    ],
    url: SITE_URL.origin,
    description: DEFAULT_DESCRIPTION,
    keywords: BRAND_SEARCH_TERMS.join(", "),
    inLanguage: ["en", "km"],
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL.origin}/home?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

function getSoftwareApplicationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: PRODUCT_NAME,
    alternateName: [
      CORE_BRAND_NAME,
      SITE_NAME,
      SEARCH_BRAND_NAME,
      BRAND_NAME,
      "A8S deployment platform",
      "Autonomous deployment platform",
    ],
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    url: SITE_URL.origin,
    image: new URL(DEFAULT_SOCIAL_IMAGE, SITE_URL).toString(),
    description: DEFAULT_DESCRIPTION,
    keywords: BRAND_SEARCH_TERMS.join(", "),
    publisher: {
      "@type": "Organization",
      name: CORE_BRAND_NAME,
      alternateName: BRAND_NAME,
      url: SITE_URL.origin,
    },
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
  getSoftwareApplicationSchema,
  getWebsiteSchema,
  PRODUCT_NAME,
  SEARCH_BRAND_NAME,
  SITE_NAME,
  SITE_ORIGIN,
  SITE_URL,
};
