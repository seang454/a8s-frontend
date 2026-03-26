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

export type HomeLocale = "EN" | "KH";

export type GuideSectionMessages = {
  hero: string;
  "tech-stack": string;
  features: string;
  "how-it-works": string;
  steps: string;
};

export type HomeMessages = {
  locale: {
    switchLabel: string;
  };
  navbar: {
    signIn: string;
    getStarted: string;
    allFeatures: string;
  };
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
  featuresSection: {
    eyebrow: string;
    title: string;
  };
  stepsSection: {
    lead: string;
    accent: string;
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
  heroCards: HeroCardsCopy;
  features: FeatureCopy;
  steps: StepsCopy;
  howItWorks: HowItWorksCopy;
};

export type HomeI18nContextValue = {
  locale: HomeLocale;
  setLocale: (locale: HomeLocale) => void;
  toggleLocale: () => void;
  messages: HomeMessages;
  navigation: {
    navbar: SiteMenuItem[];
    footer: SiteMenuItem[];
  };
  heroCards: HeroCardData[];
  features: FeatureData[];
  steps: StepData[];
};
