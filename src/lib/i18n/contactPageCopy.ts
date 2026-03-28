import enContactMessages from "../../../public/locales/en/contact.json";
import kmContactMessages from "../../../public/locales/km/contact.json";
import type { ContactPageCopy } from "@/types/contact";
import type { AppLocale } from "@/types/i18n";

const contactPageCopyByLocale: Record<AppLocale, ContactPageCopy> = {
  EN: enContactMessages as ContactPageCopy,
  KH: kmContactMessages as ContactPageCopy,
};

export function getContactPageCopy(locale: AppLocale) {
  return contactPageCopyByLocale[locale];
}
