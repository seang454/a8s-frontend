import { useMemo } from "react";
import { useLocale } from "@/hooks/useLocale";
import { createDashboardTranslate } from "@/lib/i18n/dashboardCopy";

/** Dashboard counterpart of useSiteI18n: the shared locale plus `t()`. */
export function useDashboardI18n() {
  const { locale, setLocale, toggleLocale } = useLocale();
  const t = useMemo(() => createDashboardTranslate(locale), [locale]);

  return { locale, setLocale, toggleLocale, t };
}
