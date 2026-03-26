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
import { getFeatures, getHeroCards, getSteps } from "@/data/homeData";
import { getSiteNavigation } from "@/data/siteNavigation";
import type {
  HomeI18nContextValue,
  HomeLocale,
  HomeMessages,
} from "@/types/homeI18n";

const LOCALE_STORAGE_KEY = "autonomous-home-locale";

const localeMessages = {
  EN: enHomeMessages,
  KH: kmHomeMessages,
} satisfies Record<HomeLocale, HomeMessages>;

const I18nContext = createContext<HomeI18nContextValue | null>(null);

function applyLocale(locale: HomeLocale) {
  document.documentElement.lang = locale === "KH" ? "km" : "en";
}

function isLocale(value: string | null): value is HomeLocale {
  return value === "EN" || value === "KH";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<HomeLocale>("EN");

  useEffect(() => {
    const storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    let frameId = 0;

    if (isLocale(storedLocale)) {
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
    applyLocale(locale);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  const messages = localeMessages[locale];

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

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18nContext() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useI18nContext must be used inside I18nProvider");
  }

  return context;
}
