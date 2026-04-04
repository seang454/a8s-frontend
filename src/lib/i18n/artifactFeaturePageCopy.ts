import enArtifactFeatureMessages from "../../../public/locales/en/artifact-feature.json";
import kmArtifactFeatureMessages from "../../../public/locales/km/artifact-feature.json";
import type { AppLocale } from "@/types/i18n";
import type { ArtifactFeaturePageCopy } from "@/types/artifactFeature";

const artifactFeaturePageCopyByLocale: Record<AppLocale, ArtifactFeaturePageCopy> = {
  EN: enArtifactFeatureMessages as ArtifactFeaturePageCopy,
  KH: kmArtifactFeatureMessages as ArtifactFeaturePageCopy,
};

export function getArtifactFeaturePageCopy(locale: AppLocale) {
  return artifactFeaturePageCopyByLocale[locale];
}
