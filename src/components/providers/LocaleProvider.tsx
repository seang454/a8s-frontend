"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getLocaleHtmlLang,
  LOCALE_COOKIE_KEY,
  LOCALE_STORAGE_KEY,
} from "@/lib/appPreferences";
import type { AppLocale, LocaleContextValue } from "@/types/i18n";

const LocaleContext = createContext<LocaleContextValue | null>(null);

function applyLocale(locale: AppLocale) {
  document.documentElement.lang = getLocaleHtmlLang(locale);
  document.documentElement.dataset.locale = locale;
}

function persistLocale(locale: AppLocale) {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  document.cookie = `${LOCALE_COOKIE_KEY}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function LocaleProvider({
  children,
  initialLocale = "EN",
}: {
  children: ReactNode;
  initialLocale?: AppLocale;
}) {
  const [locale, setLocaleState] = useState<AppLocale>(initialLocale);

  useEffect(() => {
    applyLocale(locale);
    persistLocale(locale);
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale: (nextLocale) => setLocaleState(nextLocale),
      toggleLocale: () =>
        setLocaleState((currentLocale) =>
          currentLocale === "EN" ? "KH" : "EN",
        ),
    }),
    [locale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocaleContext() {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error("useLocaleContext must be used inside LocaleProvider");
  }

  return context;
}
