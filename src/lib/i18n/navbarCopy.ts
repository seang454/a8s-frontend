import enNavbarMessages from "../../../public/locales/en/navbar.json";
import kmNavbarMessages from "../../../public/locales/km/navbar.json";
import type { AppLocale, NavbarCopy } from "@/types/i18n";

const navbarCopyByLocale = {
  EN: enNavbarMessages,
  KH: kmNavbarMessages,
} satisfies Record<AppLocale, NavbarCopy>;

export function getNavbarCopy(locale: AppLocale) {
  return navbarCopyByLocale[locale];
}
