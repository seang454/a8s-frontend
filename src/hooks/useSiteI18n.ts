import { useMemo } from "react";
import { getSiteNavigation } from "@/data/siteNavigation";
import { getFooterCopy } from "@/lib/i18n/footerCopy";
import { getHomePageCopy } from "@/lib/i18n/homePageCopy";
import { getNavbarCopy } from "@/lib/i18n/navbarCopy";
import { useLocale } from "@/hooks/useLocale";
import type { SiteI18nValue } from "@/types/i18n";

export function useSiteI18n(): SiteI18nValue {
  const localeState = useLocale();
  const homeMessages = getHomePageCopy(localeState.locale);
  const navbarCopy = getNavbarCopy(localeState.locale);
  const footerCopy = getFooterCopy(localeState.locale);
  const { navigation: navbarNavigation, ...navbarMessages } = navbarCopy;
  const { navigation: footerNavigation, ...footerMessages } = footerCopy;
  const messages = useMemo(
    () => ({
      ...homeMessages,
      navbar: navbarMessages,
      footer: footerMessages,
    }),
    [footerMessages, homeMessages, navbarMessages],
  );
  const navigation = useMemo(
    () => getSiteNavigation(navbarNavigation, footerNavigation),
    [footerNavigation, navbarNavigation],
  );

  return useMemo(
    () => ({
      ...localeState,
      messages,
      navigation,
    }),
    [localeState, messages, navigation],
  );
}
