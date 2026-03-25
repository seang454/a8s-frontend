export type SiteMenuItem = {
  label: string;
  href: string;
};

export const siteNavigation = {
  navbar: [
    { label: "Docs", href: "/home#how-it-works" },
    { label: "Features", href: "/home#features" },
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
