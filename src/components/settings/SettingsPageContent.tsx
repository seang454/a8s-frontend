"use client";

import { AlertSettingsSection } from "@/components/settings/settings-sections/AlertSettingsSection";
import { LocaleSettingsSection } from "@/components/settings/settings-sections/LocaleSettingsSection";
import { SystemKillSwitchesSection } from "@/components/settings/settings-sections/SystemKillSwitchesSection";
import { ThemeSettingsSection } from "@/components/settings/settings-sections/ThemeSettingsSection";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsList, SettingsSection } from "@/components/ui/settings-section";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { ALERT_CHANNELS_READY } from "@/lib/alerts-client";

type SettingsPageContentProps = {
  initialAlertConfig?: {
    userId: string;
    emailAddress: string;
    telegramChatId: string;
    emailEnabled: boolean;
    telegramEnabled: boolean;
  };
  projectOptions?: string[];
};

export function SettingsPageContent({
  initialAlertConfig,
  projectOptions = [],
}: SettingsPageContentProps) {
  const { t } = useDashboardI18n();
  const baseUserId = initialAlertConfig?.userId || "current-user";

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title={t("Workspace settings")}
        description={t(ALERT_CHANNELS_READY ? "Alerts, platform services, and how A8S looks for you." : "Platform services, and how A8S looks for you.")}
      />
      <SettingsList>
        {ALERT_CHANNELS_READY ? (
          <AlertSettingsSection
            baseUserId={baseUserId}
            projectOptions={projectOptions}
          />
        ) : null}
        <SystemKillSwitchesSection />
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
