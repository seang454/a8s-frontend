import enMonitorFeatureMessages from "../../../public/locales/en/monitor-feature.json";
import kmMonitorFeatureMessages from "../../../public/locales/km/monitor-feature.json";
import type { AppLocale } from "@/types/i18n";
import type { MonitorFeaturePageCopy } from "@/types/monitorFeature";

const monitorFeaturePageCopyByLocale: Record<AppLocale, MonitorFeaturePageCopy> = {
  EN: enMonitorFeatureMessages as MonitorFeaturePageCopy,
  KH: kmMonitorFeatureMessages as MonitorFeaturePageCopy,
};

export function getMonitorFeaturePageCopy(locale: AppLocale) {
  return monitorFeaturePageCopyByLocale[locale];
}
