"use client";

import { AlertChannelsSection } from "@/components/settings/settings-sections/AlertChannelsSection";
import { LocaleSettingsSection } from "@/components/settings/settings-sections/LocaleSettingsSection";
import { ThemeSettingsSection } from "@/components/settings/settings-sections/ThemeSettingsSection";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsList, SettingsSection } from "@/components/ui/settings-section";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function SettingsPageContent({ defaultEmail }: { defaultEmail: string }) {
  const { t } = useDashboardI18n();

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title={t("Workspace settings")}
        description={t("Alerts, and how A8S looks for you.")}
      />
      <SettingsList>
        <AlertChannelsSection defaultEmail={defaultEmail} />
        <SettingsSection
          title={t("Appearance")}
          description={t("Theme and language for your account.")}
        >
          <ThemeSettingsSection />
          <LocaleSettingsSection />
        </SettingsSection>
      </SettingsList>
    </div>
  );
}
