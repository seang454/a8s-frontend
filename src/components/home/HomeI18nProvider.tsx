"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import enHomeMessages from "../../../public/locales/en/home.json";
import kmHomeMessages from "../../../public/locales/km/home.json";
import {
  getFeatures,
  getHeroCards,
  getSteps,
  type FeatureCopy,
  type HeroCardsCopy,
  type StepsCopy,
} from "@/data/homeData";
import {
  getSiteNavigation,
  type SiteNavigationCopy,
  type SiteMenuItem,
} from "@/data/siteNavigation";

export type HomeLocale = "EN" | "KH";

const HOME_LOCALE_STORAGE_KEY = "autonomous-home-locale";

type GuideSectionMessages = {
  hero: string;
  "tech-stack": string;
  features: string;
  "how-it-works": string;
  steps: string;
};

type HowItWorksMessages = {
  eyebrow: string;
  title: string;
  boardEyebrow: string;
  boardTitle: string;
  rollbackTitleDesktop: string;
  rollbackTitleMobile: string;
  rollbackPreview: string;
  activePrefix: string;
  flowFallback: string;
  deliveryLines: string[];
  nodes: {
    trigger: string;
    pipeline: string;
    gitops: string;
    argocd: string;
    domain: string;
  };
  supportNodes: {
    detect: string;
    dockerfile: string;
    scan: string;
    versions: string;
  };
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
  howItWorks: HowItWorksMessages;
};

type HomeI18nContextValue = {
  locale: HomeLocale;
  setLocale: (locale: HomeLocale) => void;
  toggleLocale: () => void;
  messages: HomeMessages;
  navigation: {
    navbar: SiteMenuItem[];
    footer: SiteMenuItem[];
  };
  heroCards: ReturnType<typeof getHeroCards>;
  features: ReturnType<typeof getFeatures>;
  steps: ReturnType<typeof getSteps>;
};

const homeMessages = {
  EN: enHomeMessages,
  KH: kmHomeMessages,
} satisfies Record<HomeLocale, HomeMessages>;

const HomeI18nContext = createContext<HomeI18nContextValue | null>(null);

function applyHomeLocale(locale: HomeLocale) {
  document.documentElement.lang = locale === "KH" ? "km" : "en";
}

function isHomeLocale(value: string | null): value is HomeLocale {
  return value === "EN" || value === "KH";
}

export function HomeI18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<HomeLocale>("EN");

  useEffect(() => {
    const storedLocale = window.localStorage.getItem(HOME_LOCALE_STORAGE_KEY);
    let frameId = 0;

    if (isHomeLocale(storedLocale)) {
      frameId = window.requestAnimationFrame(() => {
        setLocaleState(storedLocale);
      });
    }

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  useEffect(() => {
    applyHomeLocale(locale);
    window.localStorage.setItem(HOME_LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  const messages = homeMessages[locale];

  const value = useMemo<HomeI18nContextValue>(
    () => ({
      locale,
      setLocale: (nextLocale) => setLocaleState(nextLocale),
      toggleLocale: () =>
        setLocaleState((currentLocale) =>
          currentLocale === "EN" ? "KH" : "EN",
        ),
      messages,
      navigation: getSiteNavigation(messages.siteNavigation),
      heroCards: getHeroCards(messages.heroCards),
      features: getFeatures(messages.features),
      steps: getSteps(messages.steps),
    }),
    [locale, messages],
  );

  return (
    <HomeI18nContext.Provider value={value}>
      {children}
    </HomeI18nContext.Provider>
  );
}

export function useHomeI18nContext() {
  const context = useContext(HomeI18nContext);

  if (!context) {
    throw new Error("useHomeI18nContext must be used inside HomeI18nProvider");
  }

  return context;
}
