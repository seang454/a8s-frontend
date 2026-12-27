"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { SettingsRow } from "@/components/ui/settings-section";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { useTheme } from "@/hooks/useTheme";

export function ThemeSettingsSection() {
  const { t } = useDashboardI18n();
  const { theme, setTheme } = useTheme();

  return (
    <SettingsRow
      title={t("Interface Theme")}
      description={t("Applies to every page on this device.")}
      control={
        <SegmentedControl
          label={t("Interface Theme")}
          value={theme}
          onChange={setTheme}
          options={[
            { value: "light", label: t("Light") },
            { value: "dark", label: t("Dark") },
          ]}
        />
      }
    />
  );
}
