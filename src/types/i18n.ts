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
import type { SiteMenuItem, SiteNavigationCopy } from "@/types/navigation";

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
  navbar: {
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
  auth: {
    title: string;
    description: string;
    continueWithKeycloak: string;
    returnHome: string;
    signedInRedirecting: string;
    errorMessage: string;
  };
  footer: {
    tagline: string;
    explore: string;
    contact: string;
    address: string;
    contactAddressLines: string[];
    schoolAddressLines: string[];
    rightsReserved: string;
    builtBy: string;
  };
  siteNavigation: SiteNavigationCopy;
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
  GuideSectionMessages,
  HomeI18nValue,
  HomePageCopy,
  HomePageMessages,
  LocaleContextValue,
  SiteI18nValue,
  SiteMessages,
};
