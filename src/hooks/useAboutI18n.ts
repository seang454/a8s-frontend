import { useMemo } from "react";
import { getAboutPageCopy } from "@/lib/i18n/aboutPageCopy";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import type { AboutPageCopy } from "@/types/about";
import type { SiteI18nValue } from "@/types/i18n";

export type AboutI18nValue = SiteI18nValue & {
  about: AboutPageCopy;
};

export function useAboutI18n(): AboutI18nValue {
  const siteI18n = useSiteI18n();

  return useMemo(
    () => ({
      ...siteI18n,
      about: getAboutPageCopy(siteI18n.locale),
    }),
    [siteI18n],
  );
}
