import enCliFeatureMessages from "../../../public/locales/en/cli-feature.json";
import kmCliFeatureMessages from "../../../public/locales/km/cli-feature.json";
import type { AppLocale } from "@/types/i18n";
import type { CliFeaturePageCopy } from "@/types/cliFeature";

const cliFeaturePageCopyByLocale: Record<AppLocale, CliFeaturePageCopy> = {
  EN: enCliFeatureMessages as CliFeaturePageCopy,
  KH: kmCliFeatureMessages as CliFeaturePageCopy,
};

export function getCliFeaturePageCopy(locale: AppLocale) {
  return cliFeaturePageCopyByLocale[locale];
}
