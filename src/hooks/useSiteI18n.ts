import { useMemo } from "react";
import { getSiteNavigation } from "@/data/siteNavigation";
import { getHomePageCopy } from "@/lib/i18n/homePageCopy";
import { useLocale } from "@/hooks/useLocale";
import type { SiteI18nValue } from "@/types/i18n";

export function useSiteI18n(): SiteI18nValue {
  const localeState = useLocale();
  const messages = getHomePageCopy(localeState.locale);

  return useMemo(
    () => ({
      ...localeState,
      messages,
      navigation: getSiteNavigation(messages.siteNavigation),
    }),
    [localeState, messages],
  );
}
