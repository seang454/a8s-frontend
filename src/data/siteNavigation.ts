export type SiteMenuItem = {
  label: string;
  href: string;
  description?: string;
  icon?: string;
  children?: SiteMenuItem[];
};

export type SiteNavigationCopy = {
  navbar: {
    docs: string;
    features: string;
    about: string;
    contact: string;
    deployment: {
      label: string;
      description: string;
    };
    monitoring: {
      label: string;
      description: string;
    };
    cli: {
      label: string;
      description: string;
    };
    artifactRegistry: {
      label: string;
      description: string;
    };
  };
  footer: {
    home: string;
    features: string;
    doc: string;
    aboutUs: string;
    contact: string;
  };
};

const siteNavigationConfig = {
  navbar: [
    { key: "docs", href: "/home#how-it-works" },
    {
      key: "features",
      href: "/home#features",
      children: [
        {
          key: "deployment",
          href: "/home#feature-deployment",
          icon: "deployment",
        },
        {
          key: "monitoring",
          href: "/home#feature-monitoring",
          icon: "monitoring",
        },
        {
          key: "cli",
          href: "/home#how-it-works",
          icon: "cli",
        },
        {
          key: "artifactRegistry",
          href: "/home#how-it-works",
          icon: "artifact-registry",
        },
      ],
    },
    { key: "about", href: "/home#about" },
    { key: "contact", href: "/home#contact" },
  ],
  footer: [
    { key: "home", href: "/home" },
    { key: "features", href: "/home#features" },
    { key: "doc", href: "/home#how-it-works" },
    { key: "aboutUs", href: "/home#about" },
    { key: "contact", href: "/home#contact" },
  ],
} as const;

export function getSiteNavigation(copy: SiteNavigationCopy) {
  return {
    navbar: [
      { label: copy.navbar.docs, href: siteNavigationConfig.navbar[0].href },
      {
        label: copy.navbar.features,
        href: siteNavigationConfig.navbar[1].href,
        children: [
          {
            label: copy.navbar.deployment.label,
            href: siteNavigationConfig.navbar[1].children[0].href,
            description: copy.navbar.deployment.description,
            icon: siteNavigationConfig.navbar[1].children[0].icon,
          },
          {
            label: copy.navbar.monitoring.label,
            href: siteNavigationConfig.navbar[1].children[1].href,
            description: copy.navbar.monitoring.description,
            icon: siteNavigationConfig.navbar[1].children[1].icon,
          },
          {
            label: copy.navbar.cli.label,
            href: siteNavigationConfig.navbar[1].children[2].href,
            description: copy.navbar.cli.description,
            icon: siteNavigationConfig.navbar[1].children[2].icon,
          },
          {
            label: copy.navbar.artifactRegistry.label,
            href: siteNavigationConfig.navbar[1].children[3].href,
            description: copy.navbar.artifactRegistry.description,
            icon: siteNavigationConfig.navbar[1].children[3].icon,
          },
        ],
      },
      { label: copy.navbar.about, href: siteNavigationConfig.navbar[2].href },
      {
        label: copy.navbar.contact,
        href: siteNavigationConfig.navbar[3].href,
      },
    ],
    footer: [
      { label: copy.footer.home, href: siteNavigationConfig.footer[0].href },
      {
        label: copy.footer.features,
        href: siteNavigationConfig.footer[1].href,
      },
      { label: copy.footer.doc, href: siteNavigationConfig.footer[2].href },
      {
        label: copy.footer.aboutUs,
        href: siteNavigationConfig.footer[3].href,
      },
      {
        label: copy.footer.contact,
        href: siteNavigationConfig.footer[4].href,
      },
    ],
  } satisfies {
    navbar: SiteMenuItem[];
    footer: SiteMenuItem[];
  };
}
