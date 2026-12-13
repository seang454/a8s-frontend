"use client";

import { AlertSettingsSection } from "@/components/settings/settings-sections/AlertSettingsSection";
import { LocaleSettingsSection } from "@/components/settings/settings-sections/LocaleSettingsSection";
import { SystemKillSwitchesSection } from "@/components/settings/settings-sections/SystemKillSwitchesSection";
import { ThemeSettingsSection } from "@/components/settings/settings-sections/ThemeSettingsSection";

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
  const baseUserId = initialAlertConfig?.userId || "current-user";

  return (
    <section
      className="grid"
      style={{
        gap: "clamp(18px, 2.5vw, 26px)",
      }}
    >
      <AlertSettingsSection
        baseUserId={baseUserId}
        projectOptions={projectOptions}
      />
      <SystemKillSwitchesSection />
      <ThemeSettingsSection />
      <LocaleSettingsSection />
    </section>
  );
}
