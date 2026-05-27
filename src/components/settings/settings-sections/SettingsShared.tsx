"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Check,
  ChevronsUpDown,
  Mail,
  MoonStar,
  Plus,
  Search,
  Settings2,
  SunMedium,
  Trash2,
} from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import type { AppLocale } from "@/types/i18n";
import type { ThemeMode } from "@/types/theme";
import { fontWeights } from "@/styles/typography";

export type AlertConfigRow = {
  id: string;
  userId: string;
  name: string;
  credential: string;
  secondaryCredential?: string;
  project: string;
};

export const radius = {
  section: 28,
  card: 22,
  panel: 18,
  control: 14,
  input: 12,
  pill: 999,
};

export function createAlertId(prefix: string, index: number) {
  return `${prefix}-${index}`;
}

export function getAlertDraftStorageKey(userId: string) {
  return `a8s-alert-draft:${userId}`;
}

export function createGoogleAlertRow(
  userId: string,
  credential = "",
  index = 1,
): AlertConfigRow {
  return {
    id: createAlertId("google-alert", index),
    userId,
    name: `Gmail Alert ${index}`,
    credential,
    project: "",
  };
}

export function createTelegramAlertRow(
  userId: string,
  credential = "",
  index = 1,
): AlertConfigRow {
  return {
    id: createAlertId("telegram-alert", index),
    userId,
    name: `Telegram Alert ${index}`,
    credential,
    secondaryCredential: "",
    project: "",
  };
}

export function SettingSection({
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
      className="grid gap-4.5"
      style={{
        padding: "clamp(20px, 3vw, 28px)",
        borderRadius: radius.section,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, var(--dashboard-panel) 18%) 100%)",
        boxShadow: "0 18px 38px var(--dashboard-shadow)",
        overflow: "hidden",
      }}
    >
      <div className="grid gap-1.75">
        <h2
          className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 24,
          }}
        >
          {title}
        </h2>
        <p
          className="type-body-sm m-0"
          style={{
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

export function AlertInput({
  placeholder,
  value,
  onChange,
  readOnly = false,
  disabled = false,
  inputStyle,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  disabled?: boolean;
  inputStyle?: CSSProperties;
}) {
  return (
    <input
      className="min-h-10.5 w-full type-body-sm box-border"
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      style={{
        padding: "0 14px",
        borderRadius: radius.input,
        border: "1px solid var(--dashboard-border)",
        background:
          readOnly || disabled
            ? "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)"
            : "var(--dashboard-panel)",
        color: disabled ? "var(--dashboard-muted)" : "var(--dashboard-text)",
        cursor: disabled ? "not-allowed" : "text",
        ...inputStyle,
      }}
    />
  );
}

export function AlertProjectSelect({
  value,
  onChange,
  options,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = options.filter((option) =>
    option.toLowerCase().includes(normalizedQuery),
  );
  const hasOptions = options.length > 0;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  return (
    <div className="w-full relative" ref={containerRef}>
      <button
        className="min-h-10.5 w-full flex items-center justify-between gap-3 type-body-sm box-border"
        type="button"
        onClick={() => {
          if (!disabled) {
            setOpen((current) => !current);
          }
        }}
        disabled={disabled}
        style={{
          padding: "0 14px",
          borderRadius: radius.input,
          border: "1px solid var(--dashboard-border)",
          background: disabled
            ? "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)"
            : "var(--dashboard-panel)",
          color: disabled
            ? "var(--dashboard-muted)"
            : value
              ? "var(--dashboard-text)"
              : "color-mix(in srgb, var(--dashboard-muted) 88%, var(--dashboard-text) 12%)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        <span
          className="overflow-hidden"
          style={{
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {value || (hasOptions ? "Choose project" : "No project yet")}
        </span>
        <ChevronsUpDown size={15} color="var(--dashboard-muted)" />
      </button>

      {open && !disabled ? (
        <div
          className="absolute left-0 right-0 z-20 p-2.5 grid gap-2.5"
          style={{
            top: "calc(100% + 8px)",
            borderRadius: radius.panel,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, var(--dashboard-panel) 14%) 100%)",
            boxShadow: "0 20px 34px var(--dashboard-shadow)",
            overflow: "hidden",
          }}
        >
          <div className="relative">
            <Search
              className="absolute left-3"
              size={14}
              color="var(--dashboard-muted)"
              style={{
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <input
              className="min-h-9.5 w-full type-body-sm box-border"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={hasOptions ? "Search project" : "No project yet"}
              disabled={!hasOptions}
              style={{
                padding: "0 12px 0 36px",
                borderRadius: radius.input,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
              }}
            />
          </div>

          <div
            className="grid gap-1.5 max-h-47"
            style={{
              overflowY: hasOptions ? "auto" : "hidden",
            }}
          >
            {!hasOptions ? (
              <p
                className="type-body-sm m-0"
                style={{
                  padding: "8px 6px",
                  color: "var(--dashboard-muted)",
                }}
              >
                No project yet.
              </p>
            ) : filteredOptions.length === 0 ? (
              <p
                className="type-body-sm m-0"
                style={{
                  padding: "8px 6px",
                  color: "var(--dashboard-muted)",
                }}
              >
                No project found.
              </p>
            ) : (
              filteredOptions.map((option) => {
                const isActive = option === value;

                return (
                  <button
                    className="min-h-10 flex items-center justify-between gap-3 cursor-pointer text-left type-body-sm"
                    key={option}
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setQuery("");
                      setOpen(false);
                    }}
                    style={{
                      padding: "0 12px",
                      borderRadius: radius.input,
                      border: "1px solid transparent",
                      background: isActive
                        ? "var(--dashboard-accent-soft)"
                        : "transparent",
                      color: isActive
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-text)",
                    }}
                  >
                    <span>{option}</span>
                    {isActive ? <Check size={14} /> : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function EmptyChannelState({
  channel,
  onAdd,
}: {
  channel: string;
  onAdd: () => void;
}) {
  return (
    <div
      className="grid gap-3 min-h-31 text-center"
      style={{
        placeItems: "center",
        padding: "18px 16px",
        borderRadius: radius.panel,
        border:
          "1px dashed color-mix(in srgb, var(--dashboard-accent) 36%, var(--dashboard-border) 64%)",
        background:
          "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 76%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 100%)",
      }}
    >
      <div className="grid gap-1.5">
        <p
          className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
          }}
        >
          No {channel} alert yet
        </p>
        <p
          className="type-body-sm m-0 max-w-105"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          Add a new {channel} alert row to configure another destination.
        </p>
      </div>
      <button
        className="min-h-9 inline-flex items-center gap-2 type-button"
        type="button"
        onClick={onAdd}
        style={{
          padding: "0 14px",
          borderRadius: radius.pill,
          border:
            "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)",
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-accent)",
          cursor: "pointer",
          opacity: 1,
          fontSize: 13,
        }}
      >
        <Plus size={14} />
        Add {channel}
      </button>
    </div>
  );
}

export function AlertConfigCard({
  name,
  credential,
  secondaryCredential,
  project,
  projectOptions,
  isEditable,
  onNameChange,
  onCredentialChange,
  onSecondaryCredentialChange,
  onProjectChange,
  credentialPlaceholder,
  secondaryCredentialPlaceholder,
  onDelete,
  onOpenSettings,
}: {
  name: string;
  credential: string;
  secondaryCredential?: string;
  project: string;
  projectOptions: string[];
  isEditable: boolean;
  onNameChange: (value: string) => void;
  onCredentialChange: (value: string) => void;
  onSecondaryCredentialChange?: (value: string) => void;
  onProjectChange: (value: string) => void;
  credentialPlaceholder: string;
  secondaryCredentialPlaceholder?: string;
  onDelete: () => void;
  onOpenSettings?: () => void;
}) {
  const hasSecondaryCredential =
    typeof secondaryCredential === "string" &&
    typeof onSecondaryCredentialChange === "function" &&
    Boolean(secondaryCredentialPlaceholder);

  return (
    <div
      className="grid gap-3"
      style={{
        padding: "14px 16px",
        borderRadius: radius.panel,
        border: "1px solid var(--dashboard-border)",
        background:
          "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div
          className="flex items-center gap-3 min-w-0"
          style={{
            flex: 1,
          }}
        >
          <span
            className="w-2.5 h-2.5"
            aria-hidden="true"
            style={{
              borderRadius: radius.pill,
              background: "var(--dashboard-accent)",
              boxShadow:
                "0 0 0 5px color-mix(in srgb, var(--dashboard-accent) 14%, transparent)",
            }}
          />
          <AlertInput
            placeholder="Alert name"
            value={name}
            onChange={onNameChange}
            readOnly={!isEditable}
            disabled={!isEditable}
            inputStyle={{
              minHeight: 40,
              borderRadius: radius.input,
              border: "none",
              padding: "0 2px",
              background: "transparent",
              fontSize: 15,
              fontWeight: fontWeights.bold,
            }}
          />
        </div>

        <div className="flex items-center gap-1">
          {onOpenSettings && project ? (
            <button
              className="inline-flex items-center justify-center"
              type="button"
              onClick={onOpenSettings}
              disabled={!isEditable}
              aria-label="Alert settings"
              style={{
                width: 32,
                height: 32,
                borderRadius: radius.pill,
                border: "none",
                background: "transparent",
                color: !isEditable ? "var(--dashboard-muted)" : "var(--dashboard-accent)",
                cursor: !isEditable ? "not-allowed" : "pointer",
              }}
            >
              <Settings2 size={16} />
            </button>
          ) : null}
          <button
            className="inline-flex items-center justify-center"
            type="button"
            onClick={onDelete}
            disabled={!isEditable}
            aria-label="Delete alert row"
            style={{
              width: 32,
              height: 32,
              borderRadius: radius.pill,
              border: "none",
              background: "transparent",
              color: !isEditable ? "var(--dashboard-muted)" : "#ff6a18",
              cursor: !isEditable ? "not-allowed" : "pointer",
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: hasSecondaryCredential
            ? "repeat(auto-fit, minmax(min(100%, 180px), 1fr))"
            : "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
        }}
      >
        <AlertInput
          placeholder={credentialPlaceholder}
          value={credential}
          onChange={onCredentialChange}
          readOnly={!isEditable}
          disabled={!isEditable}
        />
        {hasSecondaryCredential ? (
          <AlertInput
            placeholder={secondaryCredentialPlaceholder!}
            value={secondaryCredential}
            onChange={onSecondaryCredentialChange!}
            readOnly={!isEditable}
            disabled={!isEditable}
          />
        ) : null}
        <AlertProjectSelect
          value={project}
          onChange={onProjectChange}
          options={projectOptions}
          disabled={!isEditable}
        />
      </div>
    </div>
  );
}

export function AlertChannelCard({
  title,
  icon: Icon,
  children,
  onAdd,
}: {
  title: string;
  icon: typeof Mail;
  children: ReactNode;
  onAdd: () => void;
}) {
  return (
    <div className="grid gap-2.5 self-start">
      <div
        className="min-h-12 flex items-center justify-between gap-3"
        style={{
          padding: "0 14px",
          borderRadius: radius.panel,
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "#ffffff",
          boxShadow: "0 12px 28px rgb(255 106 24 / 0.2)",
        }}
      >
        <span className="gap-2.5 inline-flex items-center type-body-strong weight-bold">
          <Icon size={17} />
          {title}
        </span>
        <button
          className="w-7 h-7 inline-flex items-center justify-center"
          type="button"
          onClick={onAdd}
          aria-label={`Add ${title} alert`}
          style={{
            borderRadius: radius.pill,
            border: "1px solid rgb(255 255 255 / 0.4)",
            background: "rgb(255 255 255 / 0.15)",
            color: "#ffffff",
            cursor: "pointer",
          }}
        >
          <Plus size={15} />
        </button>
      </div>

      <div
        className="grid gap-2.5 pl-2.5"
        style={{
          borderLeft:
            "2px solid color-mix(in srgb, var(--dashboard-accent) 60%, transparent)",
        }}
      >
        <div
          className="grid gap-2.5 content-start"
          style={{
            padding: "14px 16px",
            borderRadius: radius.panel,
            border: "1px solid var(--dashboard-border)",
            background:
              "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function ThemeCard({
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
      className="p-3.5 grid gap-3.5 cursor-pointer text-left"
      type="button"
      onClick={() => onSelect(mode)}
      style={{
        borderRadius: radius.card,
        border: `1px solid ${
          isActive
            ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
            : "var(--dashboard-border)"
        }`,
        background: isActive
          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 42%, var(--dashboard-panel) 58%) 0%, var(--dashboard-panel) 100%)"
          : "var(--dashboard-panel)",
        boxShadow: isActive
          ? "0 16px 30px var(--dashboard-shadow)"
          : "0 8px 20px transparent",
        transition:
          "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
        overflow: "hidden",
      }}
    >
      <div
        className="min-h-43 p-3.5 grid gap-3 box-border relative overflow-hidden"
        style={{
          borderRadius: radius.panel,
          border: "1px solid var(--dashboard-border)",
          background: cardBackground,
        }}
      >
        <div
          className="absolute w-35 h-35"
          aria-hidden="true"
          style={{
            inset: "auto -28px -46px auto",
            borderRadius: radius.pill,
            background: isLight
              ? "radial-gradient(circle, rgb(255 148 88 / 0.24) 0%, rgb(255 148 88 / 0) 70%)"
              : "radial-gradient(circle, rgb(73 153 255 / 0.24) 0%, rgb(73 153 255 / 0) 72%)",
          }}
        />
        <div className="flex items-center justify-between gap-3">
          <span
            className="inline-flex items-center gap-2 min-h-8 type-caption weight-bold"
            style={{
              padding: "0 12px",
              borderRadius: radius.pill,
              background: isLight
                ? "rgb(255 255 255 / 0.76)"
                : "rgb(8 15 29 / 0.58)",
              color: isLight ? "#3d3123" : "#dbe8ff",
              border: `1px solid ${
                isLight ? "rgb(255 183 134 / 0.34)" : "rgb(88 127 212 / 0.26)"
              }`,
            }}
          >
            <Icon size={14} />
            {isLight ? "Warm studio" : "Midnight control"}
          </span>
          {isActive ? (
            <span
              className="inline-flex items-center gap-1.5 min-h-7 type-caption weight-bold"
              style={{
                padding: "0 10px",
                borderRadius: radius.pill,
                background: "var(--dashboard-accent)",
                color: "#ffffff",
              }}
            >
              <Check size={13} />
              Active
            </span>
          ) : null}
        </div>

        <div
          className="grid gap-2.5 min-h-23"
          style={{
            gridTemplateColumns: "88px 1fr",
          }}
        >
          <div
            style={{
              borderRadius: radius.control,
              background: isLight ? "#f4f5f8" : "#212e47",
              border: `1px solid ${isLight ? "#ebe6de" : "#253450"}`,
            }}
          />
          <div className="grid gap-2.5">
            <div
              className="h-4 w-[42%]"
              style={{
                borderRadius: radius.pill,
                background: isLight ? "#eef1f6" : "#283758",
              }}
            />
            <div
              className="grid gap-2.5"
              style={{
                gridTemplateColumns: "1fr 1fr",
                flex: 1,
              }}
            >
              <div
                style={{
                  borderRadius: radius.input,
                  background: panelBackground,
                  border: `1px solid ${isLight ? "#edf0f5" : "#24324f"}`,
                }}
              />
              <div
                style={{
                  borderRadius: radius.input,
                  background: panelBackground,
                  border: `1px solid ${isLight ? "#edf0f5" : "#24324f"}`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {(isLight
            ? ["Warm surfaces", "Soft contrast", "Day-ready"]
            : ["Focused contrast", "Deep panels", "Night-ready"]
          ).map((item) => (
            <span
              className="inline-flex items-center min-h-6 type-caption"
              key={item}
              style={{
                padding: "0 10px",
                borderRadius: radius.pill,
                background: isLight
                  ? "rgb(255 255 255 / 0.74)"
                  : "rgb(9 16 30 / 0.52)",
                color: isLight ? "#56493c" : "#c9d7f4",
                border: `1px solid ${
                  isLight ? "rgb(236 220 209 / 0.9)" : "rgb(48 67 106 / 0.86)"
                }`,
              }}
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="grid gap-1">
          <span
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
            }}
          >
            {mode === "light" ? "Light" : "Dark"}
          </span>
          <span
            className="type-caption"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            {isActive
              ? "Currently active across the app"
              : "Switch to preview this interface mood"}
          </span>
        </div>
        <span
          className="w-5 h-5 grid"
          aria-hidden="true"
          style={{
            borderRadius: radius.pill,
            border: `1px solid ${
              isActive ? "var(--dashboard-accent)" : "var(--dashboard-border)"
            }`,
            background: isActive ? "var(--dashboard-accent)" : "transparent",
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

export function LocaleCard({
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
      className="min-h-22 flex items-center justify-between gap-3 cursor-pointer text-left"
      type="button"
      onClick={() => onSelect(code)}
      style={{
        padding: "16px 18px",
        borderRadius: radius.panel,
        border: `1px solid ${
          isActive
            ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
            : "var(--dashboard-border)"
        }`,
        background: isActive
          ? "linear-gradient(135deg, var(--dashboard-accent-soft) 0%, var(--dashboard-panel) 100%)"
          : "var(--dashboard-panel)",
      }}
    >
      <div className="grid gap-1">
        <span
          className="type-body-strong"
          style={{
            color: "var(--dashboard-text)",
          }}
        >
          <LocalizedText text={title} />
        </span>
        <span
          className="type-body-sm"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          <LocalizedText text={subtitle} />
        </span>
      </div>
      <span className="grid gap-2 justify-items-center">
        <span
          className="min-w-10.5 min-h-7 inline-flex items-center justify-center type-caption weight-bold"
          style={{
            padding: "0 10px",
            borderRadius: radius.pill,
            background: isActive
              ? "var(--dashboard-accent)"
              : "var(--dashboard-panel-soft)",
            color: isActive ? "#ffffff" : "var(--dashboard-muted-strong)",
            letterSpacing: "0.08em",
          }}
        >
          {code}
        </span>
      </span>
    </button>
  );
}
