import { useMemo } from "react";
import { getFeatures, getHeroCards, getSteps } from "@/data/homeData";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import type { HomeI18nValue } from "@/types/i18n";

export function useHomeI18n(): HomeI18nValue {
  const siteI18n = useSiteI18n();
  const { messages } = siteI18n;

  return useMemo(
    () => ({
      ...siteI18n,
      heroCards: getHeroCards(messages.heroCards),
      features: getFeatures(messages.features),
      steps: getSteps(messages.steps),
    }),
    [messages, siteI18n],
  );
}
