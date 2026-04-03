import enDeploymentFeatureMessages from "../../../public/locales/en/deployment-feature.json";
import kmDeploymentFeatureMessages from "../../../public/locales/km/deployment-feature.json";
import type { AppLocale } from "@/types/i18n";
import type { DeploymentFeaturePageCopy } from "@/types/deploymentFeature";

const deploymentFeaturePageCopyByLocale: Record<AppLocale, DeploymentFeaturePageCopy> = {
  EN: enDeploymentFeatureMessages as DeploymentFeaturePageCopy,
  KH: kmDeploymentFeatureMessages as DeploymentFeaturePageCopy,
};

export function getDeploymentFeaturePageCopy(locale: AppLocale) {
  return deploymentFeaturePageCopyByLocale[locale];
}
