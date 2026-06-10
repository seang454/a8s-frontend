import type {
  FooterNavigationCopy,
  NavbarNavigationCopy,
  SiteMenuItem,
} from "@/types/navigation";

const siteNavigationConfig = {
  navbar: [
    { key: "docs", href: "https://doc.autonomous-istad.com", external: true },
    {
      key: "features",
      href: "/features/deployment-features",
      children: [
        {
          key: "deployment",
          href: "/features/deployment-features",
          icon: "deployment",
        },
        {
          key: "monitoring",
          href: "/features/monitor-features",
          icon: "monitoring",
        },
        {
          key: "cli",
          href: "/features/cli-features",
          icon: "cli",
        },
        {
          key: "artifactRegistry",
          href: "/features/artifact-features",
          icon: "artifact-registry",
        },
      ],
    },
    { key: "pricing", href: "/pricing" },
    { key: "about", href: "/about" },
    { key: "contact", href: "/contact" },
  ],
  footer: [
    { key: "home", href: "/home" },
    { key: "features", href: "/features/deployment-features" },
    { key: "doc", href: "https://doc.autonomous-istad.com", external: true },
    { key: "aboutUs", href: "/about" },
  ],
} as const;

function getSiteNavigation(
  navbarCopy: NavbarNavigationCopy,
  footerCopy: FooterNavigationCopy,
) {
  return {
    navbar: [
      { label: navbarCopy.docs, href: siteNavigationConfig.navbar[0].href, external: siteNavigationConfig.navbar[0].external },
      {
        label: navbarCopy.features,
        href: siteNavigationConfig.navbar[1].href,
        children: [
          {
            label: navbarCopy.deployment.label,
            href: siteNavigationConfig.navbar[1].children[0].href,
            description: navbarCopy.deployment.description,
            icon: siteNavigationConfig.navbar[1].children[0].icon,
          },
          {
            label: navbarCopy.monitoring.label,
            href: siteNavigationConfig.navbar[1].children[1].href,
            description: navbarCopy.monitoring.description,
            icon: siteNavigationConfig.navbar[1].children[1].icon,
          },
          {
            label: navbarCopy.cli.label,
            href: siteNavigationConfig.navbar[1].children[2].href,
            description: navbarCopy.cli.description,
            icon: siteNavigationConfig.navbar[1].children[2].icon,
            badge: navbarCopy.cli.badge,
          },
          {
            label: navbarCopy.artifactRegistry.label,
            href: siteNavigationConfig.navbar[1].children[3].href,
            description: navbarCopy.artifactRegistry.description,
            icon: siteNavigationConfig.navbar[1].children[3].icon,
          },
        ],
      },
      { label: navbarCopy.pricing, href: siteNavigationConfig.navbar[2].href },
      { label: navbarCopy.about, href: siteNavigationConfig.navbar[3].href },
      {
        label: navbarCopy.contact,
        href: siteNavigationConfig.navbar[4].href,
      },
    ],
    footer: [
      { label: footerCopy.home, href: siteNavigationConfig.footer[0].href },
      {
        label: footerCopy.features,
        href: siteNavigationConfig.footer[1].href,
      },
      { label: footerCopy.doc, href: siteNavigationConfig.footer[2].href, external: siteNavigationConfig.footer[2].external },
      {
        label: footerCopy.aboutUs,
        href: siteNavigationConfig.footer[3].href,
      },
    ],
  } satisfies {
    navbar: SiteMenuItem[];
    footer: SiteMenuItem[];
  };
}

export { getSiteNavigation };
