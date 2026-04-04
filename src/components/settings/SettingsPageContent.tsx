"use client";

import { useState, type ReactNode } from "react";
import {
  Check,
  Languages,
  Mail,
  MessageCircleMore,
  MoonStar,
  PencilLine,
  Plus,
  Sparkles,
  SunMedium,
  Trash2,
} from "lucide-react";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import type { AppLocale } from "@/types/i18n";
import type { ThemeMode } from "@/types/theme";
import { fontWeights, typography } from "@/styles/typography";

type NotificationRule = {
  id: string;
  teamName: string;
  tag: string;
  audience: string;
};

const telegramTemplates = [
  { teamName: "Platform Team", tag: "deployment", audience: "workspace-admin" },
  { teamName: "Team One", tag: "message", audience: "project-user" },
  { teamName: "Release Squad", tag: "alert", audience: "project-maintainer" },
] as const;

const googleTemplates = [
  { teamName: "Workspace Owners", tag: "summary", audience: "workspace-admin" },
  { teamName: "Project Leads", tag: "message", audience: "project-user" },
  { teamName: "On-call Team", tag: "incident", audience: "workspace-admin" },
] as const;

function createRule(channel: "telegram" | "google", index: number): NotificationRule {
  const templates = channel === "telegram" ? telegramTemplates : googleTemplates;
  const template = templates[(index - 1) % templates.length];

  return {
    id: `${channel}-${index}`,
    teamName: template.teamName,
    tag: template.tag,
    audience: template.audience,
  };
}

function SettingSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      style={{
        display: "grid",
        gap: 18,
        padding: "clamp(20px, 3vw, 28px)",
        borderRadius: 28,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, var(--dashboard-panel) 18%) 100%)",
        boxShadow: "0 18px 38px var(--dashboard-shadow)",
      }}
    >
      <div style={{ display: "grid", gap: 7 }}>
        <h2
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 24,
          }}
        >
          {title}
        </h2>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

function EmptyChannelState({
  channel,
  onAdd,
}: {
  channel: string;
  onAdd: () => void;
}) {
  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        gap: 12,
        minHeight: 148,
        padding: "20px 18px",
        borderRadius: 18,
        border: "1px dashed color-mix(in srgb, var(--dashboard-accent) 36%, var(--dashboard-border) 64%)",
        background:
          "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 76%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 100%)",
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 18,
          display: "grid",
          placeItems: "center",
          color: "var(--dashboard-accent)",
          background: "var(--dashboard-panel)",
          border: "1px solid var(--dashboard-border)",
        }}
      >
        <Plus size={20} />
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        <p
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
          }}
        >
          No
          {" "}
          {channel}
          {" "}
          channel yet
        </p>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
            maxWidth: 460,
          }}
        >
          Click the add button to create your first
          {" "}
          {channel}
          {" "}
          notification rule.
        </p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        style={{
          minHeight: 38,
          padding: "0 14px",
          borderRadius: 999,
          border: "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)",
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-accent)",
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          cursor: "pointer",
          ...typography.button,
          fontSize: 13,
        }}
      >
        <Plus size={14} />
        Add
        {" "}
        {channel}
      </button>
    </div>
  );
}

function NotificationBlock({
  title,
  icon: Icon,
  rows,
  onAdd,
  onDelete,
  onEdit,
}: {
  title: string;
  icon: typeof Mail;
  rows: NotificationRule[];
  onAdd: () => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const channelName = title.toLowerCase();

  return (
    <div
      style={{
        display: "grid",
        gap: 10,
      }}
    >
      <div
        style={{
          minHeight: 48,
          padding: "0 14px",
          borderRadius: 16,
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          boxShadow: "0 12px 28px rgb(255 106 24 / 0.2)",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            ...typography.bodyStrong,
            fontWeight: fontWeights.bold,
          }}
        >
          <Icon size={17} />
          {title}
        </span>
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add ${title} notification`}
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            border: "1px solid rgb(255 255 255 / 0.4)",
            background: "rgb(255 255 255 / 0.12)",
            color: "#ffffff",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <Plus size={15} />
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gap: 10,
          paddingLeft: 10,
          borderLeft: "2px solid color-mix(in srgb, var(--dashboard-accent) 60%, transparent)",
        }}
      >
        {rows.length === 0 ? (
          <EmptyChannelState channel={channelName} onAdd={onAdd} />
        ) : (
          rows.map((row) => (
            <div
              key={row.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
                padding: "14px 16px",
                borderRadius: 18,
                border: "1px solid var(--dashboard-border)",
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: "var(--dashboard-accent)",
                    boxShadow:
                      "0 0 0 5px color-mix(in srgb, var(--dashboard-accent) 14%, transparent)",
                  }}
                />
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {row.teamName}
                </span>
                {[row.tag, row.audience].map((item) => (
                  <span
                    key={item}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      minHeight: 24,
                      padding: "0 10px",
                      borderRadius: 999,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted-strong)",
                      ...typography.caption,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  onClick={() => onEdit(row.id)}
                  aria-label={`Edit ${row.teamName}`}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#39a2ff",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PencilLine size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(row.id)}
                  aria-label={`Delete ${row.teamName}`}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#ff6a18",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ThemeCard({
  mode,
  currentTheme,
  onSelect,
}: {
  mode: ThemeMode;
  currentTheme: ThemeMode;
  onSelect: (mode: ThemeMode) => void;
}) {
  const isActive = currentTheme === mode;
  const isLight = mode === "light";
  const Icon = isLight ? SunMedium : MoonStar;
  const cardBackground = isLight
    ? "linear-gradient(145deg, #fffef8 0%, #f9efe5 42%, #fffaf2 100%)"
    : "linear-gradient(145deg, #101a30 0%, #1a2440 46%, #0d1528 100%)";
  const panelBackground = isLight ? "#fbfbfc" : "#10182e";

  return (
    <button
      type="button"
      onClick={() => onSelect(mode)}
      style={{
        padding: 14,
        borderRadius: 22,
        border: `1px solid ${
          isActive
            ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
            : "var(--dashboard-border)"
        }`,
        background: isActive
          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 42%, var(--dashboard-panel) 58%) 0%, var(--dashboard-panel) 100%)"
          : "var(--dashboard-panel)",
        display: "grid",
        gap: 14,
        cursor: "pointer",
        textAlign: "left",
        boxShadow: isActive ? "0 16px 30px var(--dashboard-shadow)" : "0 8px 20px transparent",
        transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
      }}
    >
      <div
        style={{
          minHeight: 172,
          borderRadius: 18,
          border: "1px solid var(--dashboard-border)",
          background: cardBackground,
          padding: 14,
          display: "grid",
          gap: 12,
          boxSizing: "border-box",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "auto -28px -46px auto",
            width: 140,
            height: 140,
            borderRadius: 999,
            background: isLight
              ? "radial-gradient(circle, rgb(255 148 88 / 0.24) 0%, rgb(255 148 88 / 0) 70%)"
              : "radial-gradient(circle, rgb(73 153 255 / 0.24) 0%, rgb(73 153 255 / 0) 72%)",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 32,
              padding: "0 12px",
              borderRadius: 999,
              background: isLight ? "rgb(255 255 255 / 0.76)" : "rgb(8 15 29 / 0.58)",
              color: isLight ? "#3d3123" : "#dbe8ff",
              border: `1px solid ${isLight ? "rgb(255 183 134 / 0.34)" : "rgb(88 127 212 / 0.26)"}`,
              ...typography.caption,
              fontWeight: fontWeights.bold,
            }}
          >
            <Icon size={14} />
            {isLight ? "Warm studio" : "Midnight control"}
          </span>
          {isActive ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                minHeight: 28,
                padding: "0 10px",
                borderRadius: 999,
                background: "var(--dashboard-accent)",
                color: "#ffffff",
                ...typography.caption,
                fontWeight: fontWeights.bold,
              }}
            >
              <Check size={13} />
              Active
            </span>
          ) : null}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "88px 1fr",
            gap: 10,
            minHeight: 92,
          }}
        >
          <div
            style={{
              borderRadius: 14,
              background: isLight ? "#f4f5f8" : "#212e47",
              border: `1px solid ${isLight ? "#ebe6de" : "#253450"}`,
            }}
          />
          <div
            style={{
              display: "grid",
              gap: 10,
            }}
          >
            <div
              style={{
                height: 16,
                width: "42%",
                borderRadius: 999,
                background: isLight ? "#eef1f6" : "#283758",
              }}
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                flex: 1,
              }}
            >
              <div
                style={{
                  borderRadius: 12,
                  background: panelBackground,
                  border: `1px solid ${isLight ? "#edf0f5" : "#24324f"}`,
                }}
              />
              <div
                style={{
                  borderRadius: 12,
                  background: panelBackground,
                  border: `1px solid ${isLight ? "#edf0f5" : "#24324f"}`,
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {(isLight
            ? ["Warm surfaces", "Soft contrast", "Day-ready"]
            : ["Focused contrast", "Deep panels", "Night-ready"]
          ).map((item) => (
            <span
              key={item}
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: 24,
                padding: "0 10px",
                borderRadius: 999,
                background: isLight ? "rgb(255 255 255 / 0.74)" : "rgb(9 16 30 / 0.52)",
                color: isLight ? "#56493c" : "#c9d7f4",
                border: `1px solid ${isLight ? "rgb(236 220 209 / 0.9)" : "rgb(48 67 106 / 0.86)"}`,
                ...typography.caption,
              }}
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ display: "grid", gap: 4 }}>
          <span
            style={{
              ...typography.bodyStrong,
              color: "var(--dashboard-text)",
            }}
          >
            {mode === "light" ? "Light" : "Dark"}
          </span>
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
            }}
          >
            {isActive ? "Currently active across the app" : "Switch to preview this interface mood"}
          </span>
        </div>
        <span
          aria-hidden="true"
          style={{
            width: 20,
            height: 20,
            borderRadius: 999,
            border: `1px solid ${
              isActive ? "var(--dashboard-accent)" : "var(--dashboard-border)"
            }`,
            background: isActive ? "var(--dashboard-accent)" : "transparent",
            display: "grid",
            placeItems: "center",
            color: "#ffffff",
          }}
        >
          {isActive ? <Check size={12} /> : null}
        </span>
      </div>
    </button>
  );
}

function LocaleCard({
  code,
  title,
  subtitle,
  isActive,
  onSelect,
}: {
  code: AppLocale;
  title: string;
  subtitle: string;
  isActive: boolean;
  onSelect: (locale: AppLocale) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(code)}
      style={{
        minHeight: 88,
        padding: "16px 18px",
        borderRadius: 18,
        border: `1px solid ${
          isActive
            ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
            : "var(--dashboard-border)"
        }`,
        background: isActive
          ? "linear-gradient(135deg, var(--dashboard-accent-soft) 0%, var(--dashboard-panel) 100%)"
          : "var(--dashboard-panel)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <div style={{ display: "grid", gap: 4 }}>
        <span
          style={{
            ...typography.bodyStrong,
            color: "var(--dashboard-text)",
          }}
        >
          {title}
        </span>
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
          }}
        >
          {subtitle}
        </span>
      </div>
      <span
        style={{
          display: "grid",
          gap: 8,
          justifyItems: "center",
        }}
      >
        <span
          style={{
            minWidth: 42,
            minHeight: 28,
            padding: "0 10px",
            borderRadius: 999,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: isActive ? "var(--dashboard-accent)" : "var(--dashboard-panel-soft)",
            color: isActive ? "#ffffff" : "var(--dashboard-muted-strong)",
            ...typography.caption,
            fontWeight: fontWeights.bold,
            letterSpacing: "0.08em",
          }}
        >
          {code}
        </span>
      </span>
    </button>
  );
}

export function SettingsPageContent() {
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const [telegramRules, setTelegramRules] = useState<NotificationRule[]>([]);
  const [googleRules, setGoogleRules] = useState<NotificationRule[]>([]);

  const cycleRule = (rules: NotificationRule[], id: string) =>
    rules.map((rule) => {
      if (rule.id !== id) {
        return rule;
      }

      const isMessage = rule.tag === "message";
      return {
        ...rule,
        teamName: rule.teamName === "Team One" ? "Platform Team" : "Team One",
        tag: isMessage ? "deployment" : "message",
        audience: rule.audience === "project-user" ? "workspace-admin" : "project-user",
      };
    });

  return (
    <section
      style={{
        display: "grid",
        gap: "clamp(18px, 2.5vw, 26px)",
      }}
    >
      <SettingSection
        title="Alert Setting"
        description="Telegram and Google channels start empty. Click the add button when you want to create a rule for each channel."
      >
        <NotificationBlock
          title="Telegram"
          icon={MessageCircleMore}
          rows={telegramRules}
          onAdd={() =>
            setTelegramRules((current) => [
              ...current,
              createRule("telegram", current.length + 1),
            ])
          }
          onDelete={(id) =>
            setTelegramRules((current) => current.filter((rule) => rule.id !== id))
          }
          onEdit={(id) =>
            setTelegramRules((current) => cycleRule(current, id))
          }
        />

        <NotificationBlock
          title="Google"
          icon={Mail}
          rows={googleRules}
          onAdd={() =>
            setGoogleRules((current) => [
              ...current,
              createRule("google", current.length + 1),
            ])
          }
          onDelete={(id) =>
            setGoogleRules((current) => current.filter((rule) => rule.id !== id))
          }
          onEdit={(id) =>
            setGoogleRules((current) => cycleRule(current, id))
          }
        />
      </SettingSection>

      <SettingSection
        title="Interface Theme"
        description="Choose a more expressive interface style. Your selection is stored in app preferences and applied across the whole app immediately."
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
            gap: 18,
          }}
        >
          <ThemeCard mode="light" currentTheme={theme} onSelect={setTheme} />
          <ThemeCard mode="dark" currentTheme={theme} onSelect={setTheme} />
        </div>
      </SettingSection>

      <SettingSection
        title="Language"
        description="Switch the interface language with one tap. Khmer and English are both available right now."
      >
        <div
          style={{
            display: "grid",
            gap: 16,
            maxWidth: 540,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 38,
              padding: "0 12px",
              borderRadius: 999,
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
              color: "var(--dashboard-muted-strong)",
              width: "fit-content",
              ...typography.bodySm,
            }}
          >
            <Languages size={15} color="var(--dashboard-accent)" />
            Applied instantly via locale preferences
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              gap: 14,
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
            style={{
              display: "grid",
              gridTemplateColumns: "auto minmax(0, 1fr)",
              gap: 12,
              alignItems: "flex-start",
              padding: "16px 18px",
              borderRadius: 18,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 38%, transparent) 0%, var(--dashboard-panel) 100%)",
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                display: "grid",
                placeItems: "center",
                color: "var(--dashboard-accent)",
                background: "var(--dashboard-panel)",
                border: "1px solid var(--dashboard-border)",
              }}
            >
              <Sparkles size={18} />
            </div>
            <div style={{ display: "grid", gap: 5 }}>
              <p
                style={{
                  ...typography.bodyStrong,
                  margin: 0,
                  color: "var(--dashboard-text)",
                }}
              >
                Current language:
                {" "}
                {locale === "EN" ? "English" : "Khmer"}
              </p>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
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
    </section>
  );
}
