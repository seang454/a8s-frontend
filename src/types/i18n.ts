import type {
  FeatureCopy,
  FeatureData,
  HeroCardData,
  HeroCardsCopy,
  ServicesSectionCopy,
  StepData,
  StepsCopy,
} from "@/types/homeData";
import type { HowItWorksCopy } from "@/types/howItWorks";
import type {
  FooterNavigationCopy,
  NavbarNavigationCopy,
  SiteMenuItem,
} from "@/types/navigation";

type AppLocale = "EN" | "KH";

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  toggleLocale: () => void;
};

type GuideSectionMessages = {
  hero: string;
  "tech-stack": string;
  services: string;
  features: string;
  "how-it-works": string;
  steps: string;
};

type SiteMessages = {
  locale: {
    switchLabel: string;
    currentLabel: string;
  };
  theme: {
    toggleLabel: string;
  };
  navbar: NavbarMessages;
  auth: {
    title: string;
    description: string;
    continueWithKeycloak: string;
    returnHome: string;
    signedInRedirecting: string;
    errorMessage: string;
  };
  footer: FooterMessages;
};

type NavbarMessages = {
  signIn: string;
  getStarted: string;
  project: string;
  profile: string;
  settings: string;
  signOut: string;
  allFeatures: string;
  openMenu: string;
  closeMenu: string;
};

type NavbarCopy = NavbarMessages & {
  navigation: NavbarNavigationCopy;
};

type FooterMessages = {
  tagline: string;
  explore: string;
  contact: string;
  address: string;
  contactAddressLines: string[];
  schoolAddressLines: string[];
  rightsReserved: string;
  builtBy: string;
};

type FooterCopy = FooterMessages & {
  navigation: FooterNavigationCopy;
};

type SidebarCopy = {
  common: {
    back: string;
    a8sUser: string;
    signedInUser: string;
    workspaceSuffix: string;
  };
  aria: {
    openSidebar: string;
    closeSidebar: string;
    dashboardSections: string;
    openAccountMenu: string;
  };
  search: {
    title: string;
    placeholder: string;
    ariaLabel: string;
  };
  navigation: {
    sections: {
      workspace: string;
      security: string;
      observability: string;
      support: string;
      settings: string;
      project: string;
      platform: string;
    };
    workspaceItems: {
      projects: string;
      deployments: string;
      imageScanner: string;
      logs: string;
      monitoring: string;
      guide: string;
      notification: string;
      settings: string;
    };
    projectItems: {
      overview: string;
      connection: string;
      backups: string;
      operations: string;
      metrics: string;
      deployments: string;
      versions: string;
      architecture: string;
      webhook: string;
      console: string;
      logs: string;
      analytics: string;
      testingKit: string;
      environmentVariables: string;
      domains: string;
      settings: string;
    };
  };
  account: {
    account: string;
    profile: string;
    settings: string;
    theme: string;
    lightMode: string;
    darkMode: string;
    light: string;
    dark: string;
    language: string;
    english: string;
    khmer: string;
    signOut: string;
    signingOut: string;
  };
  pages: {
    newProject: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectDeployments: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectVersions: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectArchitecture: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectWebhook: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectConnection: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectBackups: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectOperations: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectMetrics: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectLogs: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectAnalytics: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectTestingKit: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectEnvironmentVariables: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectDomains: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectSettings: {
      eyebrow: string;
      title: string;
      description: string;
    };
    profile: {
      eyebrow: string;
      title: string;
      description: string;
    };
    settings: {
      eyebrow: string;
      title: string;
      description: string;
    };
    deployments: {
      eyebrow: string;
      title: string;
      description: string;
    };
    logs: {
      eyebrow: string;
      title: string;
      description: string;
    };
    monitoring: {
      eyebrow: string;
      title: string;
      description: string;
    };
    guide: {
      eyebrow: string;
      title: string;
      description: string;
    };
    notifications: {
      eyebrow: string;
      title: string;
      description: string;
    };
    imageScanner: {
      eyebrow: string;
      title: string;
      description: string;
    };
    projectOverview: {
      eyebrow: string;
      title: string;
      description: string;
    };
    default: {
      eyebrow: string;
      title: string;
      description: string;
    };
  };
};

type HomePageMessages = {
  hero: {
    badge: string;
    headline: string[];
    descriptionAfterBrand: string;
    getStarted: string;
    viewDocs: string;
    mascotGreeting: string;
  };
  guideMessages: GuideSectionMessages;
  techStack: {
    eyebrow: string;
    title: string;
  };
  poweredStack: {
    eyebrow: string;
    title: string;
  };
  servicesSection: ServicesSectionCopy;
  featuresSection: {
    eyebrow: string;
    title: string;
  };
  stepsSection: {
    eyebrow: string;
    lead: string;
    accent: string;
  };
  heroCards: HeroCardsCopy;
  features: FeatureCopy;
  steps: StepsCopy;
  howItWorks: HowItWorksCopy;
};

type HomePageLocaleMessages = Pick<SiteMessages, "locale" | "theme" | "auth"> & HomePageMessages;

type HomePageCopy = SiteMessages & HomePageMessages;

type SiteI18nValue = LocaleContextValue & {
  messages: HomePageCopy;
  navigation: {
    navbar: SiteMenuItem[];
    footer: SiteMenuItem[];
  };
};

type HomeI18nValue = SiteI18nValue & {
  messages: HomePageCopy;
  heroCards: HeroCardData[];
  features: FeatureData[];
  steps: StepData[];
};

export type {
  AppLocale,
  FooterCopy,
  FooterMessages,
  GuideSectionMessages,
  HomeI18nValue,
  HomePageCopy,
  HomePageLocaleMessages,
  HomePageMessages,
  LocaleContextValue,
  NavbarCopy,
  NavbarMessages,
  SidebarCopy,
  SiteI18nValue,
  SiteMessages,
};
