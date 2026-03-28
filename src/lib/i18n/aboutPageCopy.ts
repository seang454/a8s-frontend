import enAboutMessages from "../../../public/locales/en/about.json";
import kmAboutMessages from "../../../public/locales/km/about.json";
import type { AboutPageCopy } from "@/types/about";
import type { AppLocale } from "@/types/i18n";

const aboutPageCopyByLocale: Record<AppLocale, AboutPageCopy> = {
  EN: enAboutMessages as AboutPageCopy,
  KH: kmAboutMessages as AboutPageCopy,
};

export function getAboutPageCopy(locale: AppLocale) {
  return aboutPageCopyByLocale[locale];
}
