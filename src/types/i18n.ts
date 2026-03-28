import type {
  FeatureCopy,
  FeatureData,
  HeroCardData,
  HeroCardsCopy,
  StepData,
  StepsCopy,
} from "@/types/homeData";
import type { HowItWorksCopy } from "@/types/howItWorks";
import type { SiteMenuItem, SiteNavigationCopy } from "@/types/navigation";

export type AppLocale = "EN" | "KH";

export type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  toggleLocale: () => void;
};

export type GuideSectionMessages = {
  hero: string;
  "tech-stack": string;
  features: string;
  "how-it-works": string;
  steps: string;
};

export type SiteMessages = {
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
    allFeatures: string;
    openMenu: string;
    closeMenu: string;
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

export type HomePageMessages = {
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
  featuresSection: {
    eyebrow: string;
    title: string;
  };
  stepsSection: {
    lead: string;
    accent: string;
  };
  heroCards: HeroCardsCopy;
  features: FeatureCopy;
  steps: StepsCopy;
  howItWorks: HowItWorksCopy;
};

export type HomePageCopy = SiteMessages & HomePageMessages;

export type SiteI18nValue = LocaleContextValue & {
  messages: HomePageCopy;
  navigation: {
    navbar: SiteMenuItem[];
    footer: SiteMenuItem[];
  };
};

export type HomeI18nValue = SiteI18nValue & {
  messages: HomePageCopy;
  heroCards: HeroCardData[];
  features: FeatureData[];
  steps: StepData[];
};
