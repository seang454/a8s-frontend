import { useMemo } from "react";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { getArtifactFeaturePageCopy } from "@/lib/i18n/artifactFeaturePageCopy";
import type { ArtifactFeaturePageCopy } from "@/types/artifactFeature";
import type { SiteI18nValue } from "@/types/i18n";

type ArtifactFeatureI18nValue = SiteI18nValue & {
  artifactFeature: ArtifactFeaturePageCopy;
};

export function useArtifactFeatureI18n(): ArtifactFeatureI18nValue {
  const siteI18n = useSiteI18n();

  return useMemo(
    () => ({
      ...siteI18n,
      artifactFeature: getArtifactFeaturePageCopy(siteI18n.locale),
    }),
    [siteI18n],
  );
}
