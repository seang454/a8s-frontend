"use client";

import { AlertSettingsSection } from "@/components/settings/settings-sections/AlertSettingsSection";
import { LocaleSettingsSection } from "@/components/settings/settings-sections/LocaleSettingsSection";
import { ThemeSettingsSection } from "@/components/settings/settings-sections/ThemeSettingsSection";
import { QuotaSettingsSection } from "@/components/settings/settings-sections/QuotaSettingsSection";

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
      <QuotaSettingsSection />
      <ThemeSettingsSection />
      <LocaleSettingsSection />
    </section>
  );
}
