export type SiteMenuItem = {
  label: string;
  href: string;
  description?: string;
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
          label: "Project management",
          href: "/home#feature-project-management",
          description: "Projects and rollout controls",
        },
        {
          label: "Deployment",
          href: "/home#feature-deployment",
          description: "Track live and failed deploys",
        },
        {
          label: "Logs",
          href: "/home#feature-logs",
          description: "Search build and runtime logs",
        },
        {
          label: "Monitoring",
          href: "/home#feature-monitoring",
          description: "Usage, alerts, and health",
        },
        {
          label: "Guide Page",
          href: "/home#feature-guide-page",
          description: "Setup docs and walkthroughs",
        },
        {
          label: "User Profile",
          href: "/home#feature-user-profile",
          description: "Manage account details",
        },
        {
          label: "Settings",
          href: "/home#feature-settings",
          description: "Channels, theme, language",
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
