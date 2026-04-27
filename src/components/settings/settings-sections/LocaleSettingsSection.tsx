"use client";

import { Languages, Sparkles } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useLocale } from "@/hooks/useLocale";
import {
  LocaleCard,
  SettingSection,
  radius,
} from "@/components/settings/settings-sections/SettingsShared";

export function LocaleSettingsSection() {
  const { locale, setLocale } = useLocale();

  return (
    <SettingSection
      title="Language"
      description="Switch the interface language with one tap. Khmer and English are both available right now."
    >
      <div className="grid gap-4 max-w-135">
        <div
          className="inline-flex items-center gap-2 min-h-9.5 type-body-sm"
          style={{
            padding: "0 12px",
            borderRadius: radius.pill,
            border: "1px solid var(--dashboard-border)",
            background:
              "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
            color: "var(--dashboard-muted-strong)",
            width: "fit-content",
          }}
        >
          <Languages size={15} color="var(--dashboard-accent)" />
          Applied instantly via locale preferences
        </div>

        <div
          className="grid gap-3.5"
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
          }}
        >
          <LocaleCard
            code="EN"
            title="English"
            subtitle="Use the interface in English"
            isActive={locale === "EN"}
            onSelect={setLocale}
          />
          <LocaleCard
            code="KH"
            title="Khmer"
            subtitle="ប្ដូរភាសាចំណុចប្រទាក់ទៅជាភាសាខ្មែរ"
            isActive={locale === "KH"}
            onSelect={setLocale}
          />
        </div>

        <div
          className="grid gap-3 items-start"
          style={{
            gridTemplateColumns: "auto minmax(0, 1fr)",
            padding: "16px 18px",
            borderRadius: radius.panel,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 38%, transparent) 0%, var(--dashboard-panel) 100%)",
          }}
        >
          <div
            className="w-10.5 h-10.5 grid"
            style={{
              placeItems: "center",
              borderRadius: radius.control,
              color: "var(--dashboard-accent)",
              background: "var(--dashboard-panel)",
              border: "1px solid var(--dashboard-border)",
            }}
          >
            <Sparkles size={18} />
          </div>
          <div className="grid gap-1.25">
            <p
              className="type-body-strong m-0"
              style={{
                color: "var(--dashboard-text)",
              }}
            >
              <LocalizedText
                text={`Current language: ${locale === "EN" ? "English" : "Khmer"}`}
              />
            </p>
            <p
              className="type-body-sm m-0"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Theme, locale, and layout preferences now react instantly, while
              notification channels only appear after you intentionally add them.
            </p>
          </div>
        </div>
      </div>
    </SettingSection>
  );
}
