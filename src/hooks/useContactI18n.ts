import { useMemo } from "react";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { getContactPageCopy } from "@/lib/i18n/contactPageCopy";
import type { ContactPageCopy } from "@/types/contact";
import type { SiteI18nValue } from "@/types/i18n";

export type ContactI18nValue = SiteI18nValue & {
  contact: ContactPageCopy;
};

export function useContactI18n(): ContactI18nValue {
  const siteI18n = useSiteI18n();

  return useMemo(
    () => ({
      ...siteI18n,
      contact: getContactPageCopy(siteI18n.locale),
    }),
    [siteI18n],
  );
}
