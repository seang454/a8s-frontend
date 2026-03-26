export type SiteMenuItem = {
  label: string;
  href: string;
  description?: string;
  icon?: string;
  children?: SiteMenuItem[];
};

export const siteNavigation = {
  navbar: [
    { label: "Docs", href: "/home#how-it-works" },
    {
      label: "Features",
      href: "/home#features",
      children: [
        {
          label: "Deployment",
          href: "/home#feature-deployment",
          description:
            "List and search/filter all active deployments, including failed ones.",
          icon: "deployment",
        },
        {
          label: "Monitoring",
          href: "/home#feature-monitoring",
          description: "Visualize project usage and display alerts.",
          icon: "monitoring",
        },
        {
          label: "CLI",
          href: "/home#how-it-works",
          description:
            "Control the full platform from the terminal using the platform CLI.",
          icon: "cli",
        },
        {
          label: "Artifact Registry",
          href: "/home#how-it-works",
          description: "Every build pushes a versioned Docker image to goHarbor.",
          icon: "artifact-registry",
        },
      ],
    },
    { label: "About", href: "/home#about" },
    { label: "Contact", href: "/home#contact" },
  ],
  footer: [
    { label: "Home", href: "/home" },
    { label: "Features", href: "/home#features" },
    { label: "Doc", href: "/home#how-it-works" },
    { label: "About Us", href: "/home#about" },
    { label: "Contact", href: "/home#contact" },
  ],
} as const satisfies {
  navbar: SiteMenuItem[];
  footer: SiteMenuItem[];
};
