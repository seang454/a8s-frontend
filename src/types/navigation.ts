type SiteMenuItem = {
  label: string;
  href: string;
  description?: string;
  icon?: string;
  children?: SiteMenuItem[];
};

type SiteNavigationCopy = {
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

export type {
  SiteMenuItem,
  SiteNavigationCopy,
};
