import { useMemo } from "react";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { getDeploymentFeaturePageCopy } from "@/lib/i18n/deploymentFeaturePageCopy";
import type { DeploymentFeaturePageCopy } from "@/types/deploymentFeature";
import type { SiteI18nValue } from "@/types/i18n";

type DeploymentFeatureI18nValue = SiteI18nValue & {
  deploymentFeature: DeploymentFeaturePageCopy;
};

export function useDeploymentFeatureI18n(): DeploymentFeatureI18nValue {
  const siteI18n = useSiteI18n();

  return useMemo(
    () => ({
      ...siteI18n,
      deploymentFeature: getDeploymentFeaturePageCopy(siteI18n.locale),
    }),
    [siteI18n],
  );
}
