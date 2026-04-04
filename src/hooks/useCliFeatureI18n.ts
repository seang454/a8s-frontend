import { useMemo } from "react";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { getCliFeaturePageCopy } from "@/lib/i18n/cliFeaturePageCopy";
import type { CliFeaturePageCopy } from "@/types/cliFeature";
import type { SiteI18nValue } from "@/types/i18n";

type CliFeatureI18nValue = SiteI18nValue & {
  cliFeature: CliFeaturePageCopy;
};

export function useCliFeatureI18n(): CliFeatureI18nValue {
  const siteI18n = useSiteI18n();

  return useMemo(
    () => ({
      ...siteI18n,
      cliFeature: getCliFeaturePageCopy(siteI18n.locale),
    }),
    [siteI18n],
  );
}
