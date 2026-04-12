"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ChevronsUpDown,
  Check,
  Languages,
  Mail,
  MessageCircleMore,
  MoonStar,
  Plus,
  Search,
  Sparkles,
  SunMedium,
  Trash2,
} from "lucide-react";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import type { AppLocale } from "@/types/i18n";
import type { ThemeMode } from "@/types/theme";
import { fontWeights } from "@/styles/typography";

type AlertConfigRow = {
  id: string;
  userId: string;
  name: string;
  credential: string;
  secondaryCredential?: string;
  project: string;
};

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

function createAlertId(prefix: string, index: number) {
  return `${prefix}-${index}`;
}

function getAlertDraftStorageKey(userId: string) {
  return `a8s-alert-draft:${userId}`;
}

function createGoogleAlertRow(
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

function createTelegramAlertRow(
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
    <section className="grid gap-4.5 rounded-[28px]"
      style={{
        padding: "clamp(20px, 3vw, 28px)",
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, var(--dashboard-panel) 18%) 100%)",
        boxShadow: "0 18px 38px var(--dashboard-shadow)",
      }}
    >
      <div className="grid gap-[7px]">
        <h2 className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 24,
          }}
        >
          {title}
        </h2>
        <p className="type-body-sm m-0"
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

function AlertInput({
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
    <input className="min-h-[42px] w-full rounded-[12px] type-body-sm box-border"
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      style={{
        padding: "0 14px",
        border: "1px solid var(--dashboard-border)",
        background: readOnly || disabled
          ? "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)"
          : "var(--dashboard-panel)",
        color: disabled ? "var(--dashboard-muted)" : "var(--dashboard-text)",
        cursor: disabled ? "not-allowed" : "text",
        ...inputStyle,
      }}
    />
  );
}

function AlertProjectSelect({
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
    <div className="w-full relative"
      ref={containerRef}
    >
      <button className="min-h-[42px] w-full rounded-[12px] flex items-center justify-between gap-3 type-body-sm box-border"
        type="button"
        onClick={() => {
          if (!disabled) {
            setOpen((current) => !current);
          }
        }}
        disabled={disabled}
        style={{
          padding: "0 14px",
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
        <span className="overflow-hidden"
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
        <div className="absolute left-0 right-0 z-[20] p-2.5 rounded-[16px] grid gap-2.5"
          style={{
            top: "calc(100% + 8px)",
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, var(--dashboard-panel) 14%) 100%)",
            boxShadow: "0 20px 34px var(--dashboard-shadow)",
          }}
        >
          <div className="relative"
          >
            <Search className="absolute left-[12px]"
              size={14}
              color="var(--dashboard-muted)"
              style={{
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <input className="min-h-[38px] w-full rounded-[12px] type-body-sm box-border"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={hasOptions ? "Search project" : "No project yet"}
              disabled={!hasOptions}
              style={{
                padding: "0 12px 0 36px",
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
              }}
            />
          </div>

          <div className="grid gap-1.5 max-h-[188px]"
            style={{
              overflowY: hasOptions ? "auto" : "hidden",
            }}
          >
            {!hasOptions ? (
              <p className="type-body-sm m-0"
                style={{
                  padding: "8px 6px",
                  color: "var(--dashboard-muted)",
                }}
              >
                No project yet.
              </p>
            ) : filteredOptions.length === 0 ? (
              <p className="type-body-sm m-0"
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
                  <button className="min-h-10 rounded-[12px] flex items-center justify-between gap-3 cursor-pointer text-left type-body-sm"
                    key={option}
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setQuery("");
                      setOpen(false);
                    }}
                    style={{
                      padding: "0 12px",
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

function EmptyChannelState({
  channel,
  onAdd,
  disabled = false,
}: {
  channel: string;
  onAdd: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-3 min-h-[124px] rounded-[18px] text-center"
      style={{
        placeItems: "center",
        padding: "18px 16px",
        border: "1px dashed color-mix(in srgb, var(--dashboard-accent) 36%, var(--dashboard-border) 64%)",
        background:
          "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 76%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 100%)",
      }}
    >
      <div className="grid gap-1.5">
        <p className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
          }}
        >
          No
          {" "}
          {channel}
          {" "}
          alert yet
        </p>
        <p className="type-body-sm m-0 max-w-[420px]"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          Add a new
          {" "}
          {channel}
          {" "}
          alert row to configure another destination.
        </p>
      </div>
      <button className="min-h-9 rounded-full inline-flex items-center gap-2 type-button"
        type="button"
        onClick={onAdd}
        disabled={disabled}
        style={{
          padding: "0 14px",
          border: "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)",
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-accent)",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.58 : 1,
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

function AlertConfigCard({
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
}) {
  const hasSecondaryCredential =
    typeof secondaryCredential === "string" &&
    typeof onSecondaryCredentialChange === "function" &&
    Boolean(secondaryCredentialPlaceholder);

  return (
    <div className="grid gap-3 rounded-[18px]"
      style={{
        padding: "14px 16px",
        border: "1px solid var(--dashboard-border)",
        background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
      }}
    >
      <div className="flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0"
          style={{
            flex: 1,
          }}
        >
          <span className="w-2.5 h-2.5 rounded-full"
            aria-hidden="true"
            style={{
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
              border: "none",
              padding: "0 2px",
              background: "transparent",
              fontSize: 15,
              fontWeight: fontWeights.bold,
            }}
          />
        </div>

        <button className="inline-flex items-center justify-center"
          type="button"
          onClick={onDelete}
          disabled={!isEditable}
          aria-label="Delete alert row"
          style={{
            border: "none",
            background: "transparent",
            color: !isEditable ? "var(--dashboard-muted)" : "#ff6a18",
            cursor: !isEditable ? "not-allowed" : "pointer",
          }}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="grid gap-3"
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

function AlertChannelCard({
  title,
  icon: Icon,
  children,
  onAdd,
  isEditable,
}: {
  title: string;
  icon: typeof Mail;
  children: ReactNode;
  onAdd: () => void;
  isEditable: boolean;
}) {
  return (
    <div className="grid gap-2.5 self-start"
    >
      <div className="min-h-12 rounded-[16px] flex items-center justify-between gap-3"
        style={{
          padding: "0 14px",
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "#ffffff",
          boxShadow: "0 12px 28px rgb(255 106 24 / 0.2)",
        }}
      >
        <span className="gap-2.5 inline-flex items-center type-body-strong weight-bold"
        >
          <Icon size={17} />
          {title}
        </span>
        <button className="w-7 h-7 rounded-full inline-flex items-center justify-center"
          type="button"
          onClick={onAdd}
          disabled={!isEditable}
          aria-label={`Add ${title} alert`}
          style={{
            border: "1px solid rgb(255 255 255 / 0.4)",
            background: !isEditable ? "rgb(255 255 255 / 0.06)" : "rgb(255 255 255 / 0.12)",
            color: !isEditable ? "rgb(255 255 255 / 0.55)" : "#ffffff",
            cursor: !isEditable ? "not-allowed" : "pointer",
          }}
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="grid gap-2.5 pl-2.5"
        style={{
          borderLeft: "2px solid color-mix(in srgb, var(--dashboard-accent) 60%, transparent)",
        }}
      >
        <div className="grid gap-2.5 rounded-[18px] content-start"
          style={{
            padding: "14px 16px",
            border: "1px solid var(--dashboard-border)",
            background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
          }}
        >
          {children}
        </div>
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
    <button className="p-3.5 rounded-[22px] grid gap-3.5 cursor-pointer text-left"
      type="button"
      onClick={() => onSelect(mode)}
      style={{
        border: `1px solid ${
          isActive
            ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
            : "var(--dashboard-border)"
        }`,
        background: isActive
          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 42%, var(--dashboard-panel) 58%) 0%, var(--dashboard-panel) 100%)"
          : "var(--dashboard-panel)",
        boxShadow: isActive ? "0 16px 30px var(--dashboard-shadow)" : "0 8px 20px transparent",
        transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
      }}
    >
      <div className="min-h-[172px] rounded-[18px] p-3.5 grid gap-3 box-border relative overflow-hidden"
        style={{
          border: "1px solid var(--dashboard-border)",
          background: cardBackground,
        }}
      >
        <div className="absolute w-[140px] h-[140px] rounded-full"
          aria-hidden="true"
          style={{
            inset: "auto -28px -46px auto",
            background: isLight
              ? "radial-gradient(circle, rgb(255 148 88 / 0.24) 0%, rgb(255 148 88 / 0) 70%)"
              : "radial-gradient(circle, rgb(73 153 255 / 0.24) 0%, rgb(73 153 255 / 0) 72%)",
          }}
        />
        <div className="flex items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2 min-h-8 rounded-full type-caption weight-bold"
            style={{
              padding: "0 12px",
              background: isLight ? "rgb(255 255 255 / 0.76)" : "rgb(8 15 29 / 0.58)",
              color: isLight ? "#3d3123" : "#dbe8ff",
              border: `1px solid ${isLight ? "rgb(255 183 134 / 0.34)" : "rgb(88 127 212 / 0.26)"}`,
            }}
          >
            <Icon size={14} />
            {isLight ? "Warm studio" : "Midnight control"}
          </span>
          {isActive ? (
            <span className="inline-flex items-center gap-1.5 min-h-7 rounded-full type-caption weight-bold"
              style={{
                padding: "0 10px",
                background: "var(--dashboard-accent)",
                color: "#ffffff",
              }}
            >
              <Check size={13} />
              Active
            </span>
          ) : null}
        </div>

        <div className="grid gap-2.5 min-h-[92px]"
          style={{
            gridTemplateColumns: "88px 1fr",
          }}
        >
          <div className="rounded-[14px]"
            style={{
              background: isLight ? "#f4f5f8" : "#212e47",
              border: `1px solid ${isLight ? "#ebe6de" : "#253450"}`,
            }}
          />
          <div className="grid gap-2.5"
          >
            <div className="h-4 w-[42%] rounded-full"
              style={{
                background: isLight ? "#eef1f6" : "#283758",
              }}
            />
            <div className="grid gap-2.5"
              style={{
                gridTemplateColumns: "1fr 1fr",
                flex: 1,
              }}
            >
              <div className="rounded-[12px]"
                style={{
                  background: panelBackground,
                  border: `1px solid ${isLight ? "#edf0f5" : "#24324f"}`,
                }}
              />
              <div className="rounded-[12px]"
                style={{
                  background: panelBackground,
                  border: `1px solid ${isLight ? "#edf0f5" : "#24324f"}`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap"
        >
          {(isLight
            ? ["Warm surfaces", "Soft contrast", "Day-ready"]
            : ["Focused contrast", "Deep panels", "Night-ready"]
          ).map((item) => (
            <span className="inline-flex items-center min-h-6 rounded-full type-caption"
              key={item}
              style={{
                padding: "0 10px",
                background: isLight ? "rgb(255 255 255 / 0.74)" : "rgb(9 16 30 / 0.52)",
                color: isLight ? "#56493c" : "#c9d7f4",
                border: `1px solid ${isLight ? "rgb(236 220 209 / 0.9)" : "rgb(48 67 106 / 0.86)"}`,
              }}
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3"
      >
        <div className="grid gap-1">
          <span className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
            }}
          >
            {mode === "light" ? "Light" : "Dark"}
          </span>
          <span className="type-caption"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            {isActive ? "Currently active across the app" : "Switch to preview this interface mood"}
          </span>
        </div>
        <span className="w-5 h-5 rounded-full grid"
          aria-hidden="true"
          style={{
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
    <button className="min-h-[88px] rounded-[18px] flex items-center justify-between gap-3 cursor-pointer text-left"
      type="button"
      onClick={() => onSelect(code)}
      style={{
        padding: "16px 18px",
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
        <span className="type-body-strong"
          style={{
            color: "var(--dashboard-text)",
          }}
        >
          {title}
        </span>
        <span className="type-body-sm"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          {subtitle}
        </span>
      </div>
      <span className="grid gap-2 justify-items-center"
      >
        <span className="min-w-[42px] min-h-7 rounded-full inline-flex items-center justify-center type-caption weight-bold"
          style={{
            padding: "0 10px",
            background: isActive ? "var(--dashboard-accent)" : "var(--dashboard-panel-soft)",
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

export function SettingsPageContent({
  initialAlertConfig,
  projectOptions = [],
}: SettingsPageContentProps) {
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const baseUserId = initialAlertConfig?.userId || "current-user";
  const [googleAlerts, setGoogleAlerts] = useState<AlertConfigRow[]>([]);
  const [telegramAlerts, setTelegramAlerts] = useState<AlertConfigRow[]>([]);
  const [isAlertEditing, setIsAlertEditing] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const savedDraft = window.localStorage.getItem(
      getAlertDraftStorageKey(baseUserId),
    );
    const restoreFrame = window.requestAnimationFrame(() => {
      if (!savedDraft) {
        setGoogleAlerts([]);
        setTelegramAlerts([]);
        setIsAlertEditing(true);
        return;
      }

      try {
        const parsedDraft = JSON.parse(savedDraft) as {
          googleAlerts?: AlertConfigRow[];
          telegramAlerts?: AlertConfigRow[];
        };

        if (Array.isArray(parsedDraft.googleAlerts)) {
          setGoogleAlerts(parsedDraft.googleAlerts);
        } else {
          setGoogleAlerts([]);
        }

        if (Array.isArray(parsedDraft.telegramAlerts)) {
          setTelegramAlerts(parsedDraft.telegramAlerts);
        } else {
          setTelegramAlerts([]);
        }

        setIsAlertEditing(false);
      } catch {
        window.localStorage.removeItem(getAlertDraftStorageKey(baseUserId));
        setGoogleAlerts([]);
        setTelegramAlerts([]);
        setIsAlertEditing(true);
      }
    });

    return () => {
      window.cancelAnimationFrame(restoreFrame);
    };
  }, [baseUserId]);

  return (
    <section className="grid"
      style={{
        gap: "clamp(18px, 2.5vw, 26px)",
      }}
    >
      <SettingSection
        title="Alert Setting"
        description="Configure as many alert rows as you need. Keep each channel simple with a name, credential, and project target."
      >
        <div className="inline-flex items-center gap-2 min-h-[34px] rounded-full type-body-sm"
          style={{
            padding: "0 12px",
            border: "1px solid var(--dashboard-border)",
            background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
            color: "var(--dashboard-muted-strong)",
            width: "fit-content",
          }}
        >
          <Sparkles size={14} color="var(--dashboard-accent)" />
          Current user:
          {" "}
          {baseUserId}
        </div>

        <div className="grid gap-4.5 items-start"
        >
          <AlertChannelCard
            title="Google"
            icon={Mail}
            isEditable={isAlertEditing}
            onAdd={() => {
              setGoogleAlerts((current) => [
                ...current,
                createGoogleAlertRow(baseUserId, "", current.length + 1),
              ]);
            }}
          >
            {googleAlerts.length === 0 ? (
              <EmptyChannelState
                channel="Google"
                disabled={!isAlertEditing}
                onAdd={() => {
                  setGoogleAlerts([createGoogleAlertRow(baseUserId, "", 1)]);
                }}
              />
            ) : (
              googleAlerts.map((alert) => (
                <AlertConfigCard
                  key={alert.id}
                  name={alert.name}
                  credential={alert.credential}
                  project={alert.project}
                  projectOptions={projectOptions}
                  isEditable={isAlertEditing}
                  credentialPlaceholder="Email or app credential"
                  onNameChange={(value) => {
                    setGoogleAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id ? { ...item, name: value } : item,
                      ),
                    );
                  }}
                  onCredentialChange={(value) => {
                    setGoogleAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id ? { ...item, credential: value } : item,
                      ),
                    );
                  }}
                  onProjectChange={(value) => {
                    setGoogleAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id ? { ...item, project: value } : item,
                      ),
                    );
                  }}
                  onDelete={() => {
                    setGoogleAlerts((current) => current.filter((item) => item.id !== alert.id));
                  }}
                />
              ))
            )}
          </AlertChannelCard>

          <AlertChannelCard
            title="Telegram"
            icon={MessageCircleMore}
            isEditable={isAlertEditing}
            onAdd={() => {
              setTelegramAlerts((current) => [
                ...current,
                createTelegramAlertRow(baseUserId, "", current.length + 1),
              ]);
            }}
          >
            {telegramAlerts.length === 0 ? (
              <EmptyChannelState
                channel="Telegram"
                disabled={!isAlertEditing}
                onAdd={() => {
                  setTelegramAlerts([createTelegramAlertRow(baseUserId, "", 1)]);
                }}
              />
            ) : (
              telegramAlerts.map((alert) => (
                <AlertConfigCard
                  key={alert.id}
                  name={alert.name}
                  credential={alert.credential}
                  secondaryCredential={alert.secondaryCredential ?? ""}
                  project={alert.project}
                  projectOptions={projectOptions}
                  isEditable={isAlertEditing}
                  credentialPlaceholder="Chat ID"
                  secondaryCredentialPlaceholder="Bot token"
                  onNameChange={(value) => {
                    setTelegramAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id ? { ...item, name: value } : item,
                      ),
                    );
                  }}
                  onCredentialChange={(value) => {
                    setTelegramAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id ? { ...item, credential: value } : item,
                      ),
                    );
                  }}
                  onSecondaryCredentialChange={(value) => {
                    setTelegramAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id
                          ? { ...item, secondaryCredential: value }
                          : item,
                      ),
                    );
                  }}
                  onProjectChange={(value) => {
                    setTelegramAlerts((current) =>
                      current.map((item) =>
                        item.id === alert.id ? { ...item, project: value } : item,
                      ),
                    );
                  }}
                  onDelete={() => {
                    setTelegramAlerts((current) =>
                      current.filter((item) => item.id !== alert.id),
                    );
                  }}
                />
              ))
            )}
          </AlertChannelCard>
        </div>

        <div className="flex justify-end"
        >
          <div className="grid gap-2.5 w-[min(100%,320px)]"
          >
            <button className="min-h-[42px] rounded-[14px] inline-flex items-center justify-center cursor-pointer type-button"
              type="button"
              onClick={() => {
                if (!isAlertEditing) {
                  setIsAlertEditing(true);
                  return;
                }

                const nextDraft = {
                  googleAlerts,
                  telegramAlerts,
                  savedAt: new Date().toISOString(),
                };

                window.localStorage.setItem(
                  getAlertDraftStorageKey(baseUserId),
                  JSON.stringify(nextDraft),
                );
                setIsAlertEditing(false);
              }}
              style={{
                padding: "0 16px",
                border: "none",
                background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                color: "#ffffff",
              }}
            >
              {isAlertEditing ? "Save" : "Edit"}
            </button>
          </div>
        </div>
      </SettingSection>

      <SettingSection
        title="Interface Theme"
        description="Choose a more expressive interface style. Your selection is stored in app preferences and applied across the whole app immediately."
      >
        <div className="grid gap-4.5"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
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
        <div className="grid gap-4 max-w-[540px]"
        >
          <div className="inline-flex items-center gap-2 min-h-[38px] rounded-full type-body-sm"
            style={{
              padding: "0 12px",
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
              color: "var(--dashboard-muted-strong)",
              width: "fit-content",
            }}
          >
            <Languages size={15} color="var(--dashboard-accent)" />
            Applied instantly via locale preferences
          </div>

          <div className="grid gap-3.5"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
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

          <div className="grid gap-3 items-start rounded-[18px]"
            style={{
              gridTemplateColumns: "auto minmax(0, 1fr)",
              padding: "16px 18px",
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 38%, transparent) 0%, var(--dashboard-panel) 100%)",
            }}
          >
            <div className="w-[42px] h-[42px] rounded-[14px] grid"
              style={{
                placeItems: "center",
                color: "var(--dashboard-accent)",
                background: "var(--dashboard-panel)",
                border: "1px solid var(--dashboard-border)",
              }}
            >
              <Sparkles size={18} />
            </div>
            <div className="grid gap-[5px]">
              <p className="type-body-strong m-0"
                style={{
                  color: "var(--dashboard-text)",
                }}
              >
                Current language:
                {" "}
                {locale === "EN" ? "English" : "Khmer"}
              </p>
              <p className="type-body-sm m-0"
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
    </section>
  );
}
