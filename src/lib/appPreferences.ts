import type { AppLocale } from "@/types/i18n";
import type { ThemeMode } from "@/types/theme";

export const LOCALE_STORAGE_KEY = "autonomous-locale";
export const LOCALE_COOKIE_KEY = "autonomous-locale";
export const THEME_STORAGE_KEY = "autonomous-theme";
export const THEME_COOKIE_KEY = "autonomous-theme";

export function isAppLocale(value: string | null | undefined): value is AppLocale {
  return value === "EN" || value === "KH";
}

export function getLocaleHtmlLang(locale: AppLocale) {
  return locale === "KH" ? "km" : "en";
}

export function isThemeMode(value: string | null | undefined): value is ThemeMode {
  return value === "light" || value === "dark";
}

