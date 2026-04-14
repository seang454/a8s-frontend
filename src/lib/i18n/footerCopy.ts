import enFooterMessages from "../../../public/locales/en/footer.json";
import kmFooterMessages from "../../../public/locales/km/footer.json";
import type { AppLocale, FooterCopy } from "@/types/i18n";

const footerCopyByLocale = {
  EN: enFooterMessages,
  KH: kmFooterMessages,
} satisfies Record<AppLocale, FooterCopy>;

export function getFooterCopy(locale: AppLocale) {
  return footerCopyByLocale[locale];
}
