import enHomeMessages from "../../../public/locales/en/home.json";
import kmHomeMessages from "../../../public/locales/km/home.json";
import type { AppLocale, HomePageCopy } from "@/types/i18n";

const homePageCopyByLocale = {
  EN: enHomeMessages,
  KH: kmHomeMessages,
} satisfies Record<AppLocale, HomePageCopy>;

export function getHomePageCopy(locale: AppLocale) {
  return homePageCopyByLocale[locale];
}
