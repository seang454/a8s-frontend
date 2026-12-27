"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { SettingsRow } from "@/components/ui/settings-section";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { useLocale } from "@/hooks/useLocale";

export function LocaleSettingsSection() {
  const { t } = useDashboardI18n();
  const { locale, setLocale } = useLocale();

  return (
    <SettingsRow
      title={t("Language")}
      description={t("Changes right away, with no reload.")}
      control={
        <SegmentedControl
          label={t("Language")}
          value={locale}
          onChange={setLocale}
          options={[
            { value: "EN", label: "English" },
            { value: "KH", label: "ភាសាខ្មែរ" },
          ]}
        />
      }
    />
  );
}
