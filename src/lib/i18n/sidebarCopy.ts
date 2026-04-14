import enSidebarMessages from "../../../public/locales/en/sidebar.json";
import kmSidebarMessages from "../../../public/locales/km/sidebar.json";
import type { AppLocale, SidebarCopy } from "@/types/i18n";

const sidebarCopyByLocale = {
  EN: enSidebarMessages,
  KH: kmSidebarMessages,
} satisfies Record<AppLocale, SidebarCopy>;

export function getSidebarCopy(locale: AppLocale) {
  return sidebarCopyByLocale[locale];
}
