"use client";

import { useTheme } from "@/hooks/useTheme";
import { SettingSection, ThemeCard } from "@/components/settings/settings-sections/SettingsShared";

export function ThemeSettingsSection() {
  const { theme, setTheme } = useTheme();

  return (
    <SettingSection
      title="Interface Theme"
      description="Choose a more expressive interface style. Your selection is stored in app preferences and applied across the whole app immediately."
    >
      <div
        className="grid gap-4.5"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
        }}
      >
        <ThemeCard mode="light" currentTheme={theme} onSelect={setTheme} />
        <ThemeCard mode="dark" currentTheme={theme} onSelect={setTheme} />
      </div>
    </SettingSection>
  );
}
