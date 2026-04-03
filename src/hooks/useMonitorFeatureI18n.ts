import { useMemo } from "react";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { getMonitorFeaturePageCopy } from "@/lib/i18n/monitorFeaturePageCopy";
import type { MonitorFeaturePageCopy } from "@/types/monitorFeature";
import type { SiteI18nValue } from "@/types/i18n";

type MonitorFeatureI18nValue = SiteI18nValue & {
  monitorFeature: MonitorFeaturePageCopy;
};

export function useMonitorFeatureI18n(): MonitorFeatureI18nValue {
  const siteI18n = useSiteI18n();

  return useMemo(
    () => ({
      ...siteI18n,
      monitorFeature: getMonitorFeaturePageCopy(siteI18n.locale),
    }),
    [siteI18n],
  );
}
