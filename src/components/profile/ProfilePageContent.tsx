"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Activity,
  BadgeCheck,
  Building2,
  Globe2,
  ChevronDown,
  Languages,
  Mail,
  MapPin,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardSignOutButton } from "@/components/auth/DashboardSignOutButton";

import { LocalizedText } from "@/components/LocalizedText";

import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLocale } from "@/hooks/useLocale";
import { signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import { getSidebarCopy } from "@/lib/i18n/sidebarCopy";
import {
  beginCurrentProfileProviderLink,
  deactivateCurrentProfileAccount,
  disconnectCurrentProfileProvider,
  getCurrentProfileProviderAccess,
  isProfileSessionExpiredResult,
} from "@/lib/profile-client";
import { selectProfileState } from "@/store/selectors/profile-selectors";
import {
  deleteProfileAvatar,
  discardProfileLocaleChanges,
  discardProfilePersonalChanges,
  loadCurrentProfile,
  resetProfileState,
  saveCurrentProfile,
  setProfileAvatarPreview,
  setProfileLocaleField,
  setProfilePersonalField,
  uploadProfileAvatar,
} from "@/store/slices/profile-slice";
import { borderRadius } from "@/styles/border";
import type { AppLocale } from "@/types/i18n";
import type {
  ProfileLocaleState as LocaleFormState,
  ProfilePersonalState as PersonalFormState,
  ProfileProvider,
} from "@/types/profile";
import { fontWeights, typography } from "@/styles/typography";

type ConnectedAccount = {
  id: "github" | "gitlab";
  label: string;
  subtitle: string;
  helper: string;
  connected: boolean;
  actionLabel: string;
  accessLevel: "public" | "private";
};

type FeedbackState = {
  tone: "success" | "error";
  text: string;
  previewable?: boolean;
  previewTarget?: "overview" | "avatar";
} | null;

const dashboardGlassBackground = "var(--glass-card-bg)";

const dashboardInsetBackground = "var(--form-input-bg)";

const dashboardGlassCardStyle: CSSProperties = {
  border: "1px solid var(--glass-card-border)",
  borderRadius: 24,
  background: dashboardGlassBackground,
  boxShadow: "var(--glass-card-shadow)",
  backdropFilter: "blur(14px) saturate(150%)",
  WebkitBackdropFilter: "blur(14px) saturate(150%)",
};

const dashboardSecondaryButtonStyle: CSSProperties = {
  minHeight: 40,
  padding: "0 16px",
  borderRadius: 12,
  border: "1px solid var(--glass-tray-border)",
  background: "var(--glass-elevated-bg)",
  color: "var(--app-text)",
  boxShadow: "0 2px 8px rgb(var(--app-shadow-rgb) / 0.05)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  textDecoration: "none",
  ...typography.button,
};

const dashboardPrimaryButtonStyle: CSSProperties = {
  minHeight: 40,
  padding: "0 16px",
  border: "1px solid rgb(255 255 255 / 0.14)",
  borderRadius: 12,
  backgroundImage: "var(--brand-gradient)",
  color: "#ffffff",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  textDecoration: "none",
  boxShadow: "0 8px 20px rgb(var(--primary-rgb) / 0.26)",
  ...typography.button,
};

const dashboardPillStyle: CSSProperties = {
  minHeight: 38,
  padding: "0 16px",
  borderRadius: 12,
  border: "1px solid var(--glass-tray-border)",
  background: "var(--glass-tray-bg)",
  color: "var(--app-text-soft)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  textDecoration: "none",
  ...typography.bodySm,
  fontWeight: fontWeights.medium,
};

const MAX_PROFILE_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_PROFILE_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const baseInputStyle: CSSProperties = {
  minHeight: 44,
  width: "100%",
  padding: "0 14px",
  borderRadius: 14,
  border: "1px solid var(--form-input-border)",
  background: dashboardInsetBackground,
  color: "var(--app-text)",
  outline: "none",
  boxSizing: "border-box",
  ...typography.bodySm,
};

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("")
      .slice(0, 2) || "A8"
  );
}

function joinNonEmpty(
  values: Array<string | null | undefined>,
  separator: string,
) {
  return values
    .map((value) => value?.trim() ?? "")
    .filter(Boolean)
    .join(separator);
}

function shortenValue(value: string, start = 8, end = 6) {
  if (value.length <= start + end + 3) {
    return value;
  }

  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

function renderLocalizedNode(value: ReactNode) {
  return typeof value === "string" ? <LocalizedText text={value} /> : value;
}

function toLocaleValue(language: LocaleFormState["language"]): AppLocale {
  return language === "Khmer" ? "KH" : "EN";
}

function formatMemberSince(createdAt: string | null) {
  if (!createdAt) {
    return "Unknown";
  }

  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function buildConnectedAccounts(
  linkedProviders: ProfileProvider[],
  accessLevels: Record<ProfileProvider, "public" | "private">,
) {
  return (
    [
      {
        id: "github",
        label: "GitHub",
        subtitle: "Repository access and deployment sync",
        connected: linkedProviders.includes("github"),
        accessLevel: accessLevels.github,
      },
      {
        id: "gitlab",
        label: "GitLab",
        subtitle: "Mirror pipelines and fallback repository sync",
        connected: linkedProviders.includes("gitlab"),
        accessLevel: accessLevels.gitlab,
      },
    ] as const
  ).map((account) => ({
    ...account,
    helper: account.connected
      ? "Connected for repository access in the current workspace flow."
      : "Connect this provider here when you want repository access to feel instant.",
    actionLabel: account.connected ? "Disconnect" : "Connect",
  })) satisfies ConnectedAccount[];
}

function Avatar({
  name,
  image,
  size = 88,
}: {
  name: string;
  image?: string | null;
  size?: number;
}) {
  const borderRadius = Math.max(22, Math.round(size * 0.3));

  return (
    <div
      className="overflow-hidden grid"
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius,
        placeItems: "center",
        backgroundImage: image
          ? `url(${image})`
          : "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: "#fff7ed",
        boxShadow: "0 5px 12px rgb(255 106 24 / 0.14)",
      }}
    >
      {image ? null : (
        <span
          className="type-body-strong weight-extrabold"
          style={{
            fontSize: Math.max(24, Math.round(size * 0.26)),
            letterSpacing: "0.08em",
          }}
        >
          <LocalizedText text={getInitials(name)} />
        </span>
      )}
    </div>
  );
}

function ProfileReadinessRing({ value }: { value: number }) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const ringBackground = `conic-gradient(from 210deg, var(--primary) 0deg, var(--secondary) ${clampedValue * 3.6}deg, color-mix(in srgb, var(--dashboard-border) 88%, transparent) ${clampedValue * 3.6}deg, color-mix(in srgb, var(--dashboard-border) 88%, transparent) 360deg)`;

  return (
    <div
      className="relative w-31.5 h-31.5 rounded-full grid"
      style={{
        background: ringBackground,
        placeItems: "center",
        boxShadow: "0 5px 14px rgb(255 106 24 / 0.12)",
      }}
    >
      <div
        className="w-24 h-24 rounded-full grid text-center"
        style={{
          placeItems: "center",
          border:
            "1px solid color-mix(in srgb, var(--dashboard-border) 84%, white 16%)",
          background:
            "radial-gradient(circle at top, color-mix(in srgb, var(--dashboard-panel-soft) 96%, white 4%) 0%, var(--dashboard-panel) 100%)",
        }}
      >
        <div className="grid gap-0.5">
          <span
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 24,
              lineHeight: 1,
            }}
          >
            {clampedValue}%
          </span>
          <span
            className="type-caption uppercase"
            style={{
              color: "var(--dashboard-muted)",
              letterSpacing: "0.08em",
            }}
          >
            {renderLocalizedNode("Ready")}
          </span>
        </div>
      </div>
    </div>
  );
}

function SoftPill({
  icon: Icon,
  label,
  tone = "default",
}: {
  icon: LucideIcon;
  label: ReactNode;
  tone?: "default" | "accent" | "success";
}) {
  const palette =
    tone === "success"
      ? {
          text: "#76d48a",
          background: "color-mix(in srgb, #76d48a 14%, transparent)",
          border:
            "color-mix(in srgb, #76d48a 28%, var(--dashboard-border) 72%)",
        }
      : tone === "accent"
        ? {
            text: "var(--dashboard-accent)",
            background: "var(--dashboard-accent-soft)",
            border:
              "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
          }
        : {
            text: "var(--dashboard-muted-strong)",
            background:
              "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
            border: "var(--dashboard-border)",
          };

  return (
    <span
      className="min-h-8.5 inline-flex items-center justify-center gap-2 type-caption weight-bold"
      style={{
        padding: "0 12px",
        borderRadius: borderRadius.lg,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.text,
        width: "fit-content",
        lineHeight: 1,
      }}
    >
      <Icon size={14} />
      {renderLocalizedNode(label)}
    </span>
  );
}

function StatTile({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div
      className="grid gap-1.5 p-4"
      style={{
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: dashboardInsetBackground,
      }}
    >
      <span
        className="type-caption uppercase"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: "0.08em",
        }}
      >
        {renderLocalizedNode(label)}
      </span>
      <span
        className="type-body-strong"
        style={{
          color: "var(--dashboard-text)",
          fontSize: 22,
        }}
      >
        {renderLocalizedNode(value)}
      </span>
    </div>
  );
}

function LoadingBlock({
  width = "100%",
  height = 14,
  radius = borderRadius.pill,
}: {
  width?: CSSProperties["width"];
  height?: number;
  radius?: CSSProperties["borderRadius"];
}) {
  return (
    <span
      className="block"
      aria-hidden="true"
      style={{
        width,
        height,
        borderRadius: radius,
        background:
          "linear-gradient(90deg, color-mix(in srgb, var(--dashboard-border) 78%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, white 12%) 50%, color-mix(in srgb, var(--dashboard-border) 78%, transparent) 100%)",
      }}
    />
  );
}

function SectionCard({
  id,
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
  children,
  tone = "default",
}: {
  id: string;
  icon: LucideIcon;
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  tone?: "default" | "warning";
}) {
  return (
    <section
      className="grid gap-4.5"
      id={id}
      style={{
        borderRadius: borderRadius.lg,
        padding: "clamp(20px, 3vw, 26px)",
        border:
          tone === "warning"
            ? "1px solid color-mix(in srgb, var(--primary) 26%, var(--dashboard-border) 74%)"
            : dashboardGlassCardStyle.border,
        background:
          tone === "warning"
            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, var(--primary) 10%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 94%, var(--primary) 6%) 100%)"
            : dashboardGlassBackground,
        boxShadow: dashboardGlassCardStyle.boxShadow,
        scrollMarginTop: 96,
      }}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="grid gap-2 min-w-0">
          <div
            className="inline-flex items-center gap-2.5"
            style={{
              color: tone === "warning" ? "#ff9d74" : "var(--dashboard-accent)",
            }}
          >
            <span
              className="w-8.5 h-8.5 grid"
              style={{
                placeItems: "center",
                borderRadius: borderRadius.lg,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 22%, var(--dashboard-border) 78%)",
                background:
                  tone === "warning"
                    ? "color-mix(in srgb, var(--primary) 16%, transparent)"
                    : "var(--dashboard-accent-soft)",
              }}
            >
              <Icon size={16} />
            </span>
            <span
              className="type-caption uppercase"
              style={{
                color: "var(--dashboard-muted)",
                letterSpacing: "0.08em",
              }}
            >
              {renderLocalizedNode(eyebrow)}
            </span>
          </div>
          <div className="grid gap-1.5">
            <h2
              className="type-body-strong m-0"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 20,
              }}
            >
              {renderLocalizedNode(title)}
            </h2>
            <p
              className="type-body-sm m-0 max-w-160"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              {renderLocalizedNode(description)}
            </p>
          </div>
        </div>
      </div>
      {children}
      {actions ? (
        <div className="flex justify-end pt-1">
          {actions}
        </div>
      ) : null}
    </section>
  );
}

function Field({
  label,
  helper,
  full = false,
  children,
}: {
  label: ReactNode;
  helper?: ReactNode;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      className="grid gap-2"
      style={{
        gridColumn: full ? "1 / -1" : undefined,
      }}
    >
      <span
        className="type-caption"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        {renderLocalizedNode(label)}
      </span>
      {children}
      {helper ? (
        <span
          className="type-caption"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          {renderLocalizedNode(helper)}
        </span>
      ) : null}
    </label>
  );
}

function TextInput({
  value,
  onChange,
  disabled = false,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      style={{
        ...baseInputStyle,
        opacity: disabled ? 0.84 : 1,
        cursor: disabled ? "not-allowed" : "text",
      }}
    />
  );
}

function TextAreaInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <textarea
      className="min-h-31 resize-y"
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      rows={4}
      style={{
        ...baseInputStyle,
        padding: "14px",
      }}
    />
  );
}

function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ label: string; value: string }>;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative ${open ? "z-[60]" : "z-20"}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          ...baseInputStyle,
          paddingRight: 14,
          textAlign: "left",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
        }}
      >
        <span>{selectedOption?.label || "Select"}</span>
        <ChevronDown
          size={16}
          style={{
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform 0.2s ease",
            color: "var(--dashboard-muted-strong)",
          }}
        />
      </button>

      {open ? (
        <div 
          className="absolute left-0 right-0 z-[100] overflow-auto"
          style={{
            top: "calc(100% + 8px)",
            maxHeight: 280,
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            boxShadow: dashboardGlassCardStyle.boxShadow,
            padding: 8,
            display: "grid",
            gap: 2,
          }}
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={{
                  textAlign: "left",
                  padding: "8px 12px",
                  borderRadius: borderRadius.md || 8,
                  background: active 
                    ? "var(--dashboard-accent-soft)" 
                    : "transparent",
                  color: active 
                    ? "var(--dashboard-accent)" 
                    : "var(--dashboard-text)",
                  border: "none",
                  cursor: "pointer",
                  ...typography.bodySm,
                  fontWeight: active ? fontWeights.bold : fontWeights.medium,
                  transition: "background 0.15s ease",
                }}
                onMouseOver={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)";
                  }
                }}
                onMouseOut={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = "transparent";
                  }
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function SectionButtons({
  dirty,
  onDiscard,
  onSave,
  saving = false,
}: {
  dirty: boolean;
  onDiscard: () => void;
  onSave: () => void;
  saving?: boolean;
}) {
  const disabled = saving || !dirty;

  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      <button
        type="button"
        onClick={onDiscard}
        disabled={disabled}
        style={{
          ...dashboardSecondaryButtonStyle,
          padding: "0 15px",
          color: disabled ? "var(--dashboard-muted)" : "var(--dashboard-text)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        <span className="inline-flex items-center gap-2">
          <RotateCcw size={15} />
          {renderLocalizedNode("Discard")}
        </span>
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={disabled}
        style={{
          ...dashboardPrimaryButtonStyle,
          backgroundImage: !disabled
            ? "linear-gradient(135deg, var(--primary), var(--secondary))"
            : "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 44%, var(--dashboard-border) 56%), color-mix(in srgb, var(--dashboard-muted) 40%, var(--dashboard-border) 60%))",
          cursor: disabled ? "not-allowed" : "pointer",
          boxShadow: !disabled ? "0 6px 14px rgb(255 106 24 / 0.12)" : "none",
        }}
      >
        <span className="inline-flex items-center gap-2">
          <Save size={15} />
          {renderLocalizedNode(saving ? "Saving..." : "Save changes")}
        </span>
      </button>
    </div>
  );
}

function OverviewRow({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div
      className="flex items-center justify-between gap-3"
      style={{
        borderRadius: borderRadius.lg,
        padding: "12px 14px",
        border: "1px solid var(--dashboard-border)",
        background: dashboardInsetBackground,
      }}
    >
      <span
        className="type-caption"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        {renderLocalizedNode(label)}
      </span>
      <span
        className="type-body-sm text-right max-w-47.5 overflow-hidden"
        style={{
          color: "var(--dashboard-text)",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
        }}
      >
        {renderLocalizedNode(value)}
      </span>
    </div>
  );
}

function ActivityRow({
  title,
  description,
}: {
  title: ReactNode;
  description: ReactNode;
}) {
  return (
    <div
      className="grid gap-3 items-start"
      style={{
        borderRadius: borderRadius.lg,
        padding: "14px 16px",
        border: "1px solid var(--dashboard-border)",
        background: dashboardInsetBackground,
        gridTemplateColumns: "auto minmax(0, 1fr)",
      }}
    >
      <span
        className="w-2.5 h-2.5 rounded-full mt-1.5"
        style={{
          background: "var(--dashboard-accent)",
          boxShadow:
            "0 0 0 3px color-mix(in srgb, var(--dashboard-accent) 12%, transparent)",
        }}
      />
      <div className="grid gap-1">
        <p
          className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          {renderLocalizedNode(title)}
        </p>
        <p
          className="type-body-sm m-0"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          {renderLocalizedNode(description)}
        </p>
      </div>
    </div>
  );
}

function ConnectedAccountRow({
  account,
  busy,
  disabled,
  onAccess,
  onAction,
}: {
  account: ConnectedAccount;
  busy: boolean;
  disabled?: boolean;
  onAccess: (provider: ProfileProvider) => void;
  onAction: (provider: ProfileProvider) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-4 flex-wrap"
      style={{
        borderRadius: borderRadius.lg,
        padding: "16px 18px",
        border: account.connected
          ? "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)"
          : "1px solid var(--dashboard-border)",
        background: account.connected
          ? dashboardInsetBackground
          : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 100%)",
        boxShadow:
          "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
      }}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <span
          className="w-10.5 h-10.5 grid"
          style={{
            placeItems: "center",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: account.connected
              ? "var(--dashboard-accent)"
              : "var(--dashboard-muted-strong)",
            flexShrink: 0,
          }}
        >
          {account.id === "github" ? (
            <BadgeCheck size={18} />
          ) : (
            <Globe2 size={18} />
          )}
        </span>
        <div className="grid gap-1 min-w-0">
          <div className="inline-flex items-center gap-2.5 flex-wrap">
            <span
              className="type-body-strong"
              style={{
                color: "var(--dashboard-text)",
              }}
            >
              {renderLocalizedNode(account.label)}
            </span>
            <SoftPill
              icon={account.connected ? BadgeCheck : Sparkles}
              label={account.connected ? "Connected" : "Available"}
              tone={account.connected ? "success" : "default"}
            />
            {account.connected ? (
              <SoftPill
                icon={ShieldCheck}
                label={account.accessLevel === "private" ? "Private allowed" : "Public only"}
                tone={account.accessLevel === "private" ? "success" : "default"}
              />
            ) : null}
          </div>
          <span
            className="type-body-sm"
            style={{
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {renderLocalizedNode(account.subtitle)}
          </span>
          <span
            className="type-caption"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            {renderLocalizedNode(account.helper)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {account.connected ? (
          <button
            type="button"
            onClick={() => onAccess(account.id)}
            disabled={busy || disabled}
            style={{
              ...dashboardSecondaryButtonStyle,
              opacity: busy || disabled ? 0.7 : 1,
              cursor: busy || disabled ? "wait" : "pointer",
            }}
          >
            {renderLocalizedNode("Repository access")}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onAction(account.id)}
          disabled={busy || disabled}
          style={{
            ...(account.connected
              ? dashboardSecondaryButtonStyle
              : dashboardPrimaryButtonStyle),
            opacity: busy || disabled ? 0.7 : 1,
            cursor: busy || disabled ? "wait" : "pointer",
          }}
        >
          {renderLocalizedNode(
            busy
              ? account.connected
                ? "Disconnecting..."
                : "Connecting..."
              : account.actionLabel,
          )}
        </button>
      </div>
    </div>
  );
}

export function ProfilePageContent() {
  const dispatch = useAppDispatch();
  const { locale, setLocale } = useLocale();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const localeOptions = [
    { label: "Asia/Phnom Penh (UTC+7)", value: "Asia/Phnom Penh" },
    { label: "Asia/Bangkok (UTC+7)", value: "Asia/Bangkok" },
    { label: "Asia/Singapore (UTC+8)", value: "Asia/Singapore" },
    { label: "UTC", value: "UTC" },
  ] as const;
  const languageOptions = [
    { label: "English", value: "English" },
    { label: "Khmer", value: "Khmer" },
  ] as const;
  const dateFormatOptions = [
    { label: "DD/MM/YYYY", value: "DD/MM/YYYY" },
    { label: "MM/DD/YYYY", value: "MM/DD/YYYY" },
    { label: "YYYY-MM-DD", value: "YYYY-MM-DD" },
  ] as const;

  const {
    cacheUserId,
    userId,
    hasLoadedProfile,
    image,
    loadedFromCache,
    createdAt,
    requiresReauth,
    linkedProviders,
    loadingProfile,
    savedPersonal,
    personal,
    savedLocale: savedLocaleForm,
    locale: localeForm,
    savingPersonal,
    savingLocale,
    uploadingAvatar,
    deletingAvatar,
  } = useAppSelector(selectProfileState);
  const [activeProviderAction, setActiveProviderAction] =
    useState<ProfileProvider | null>(null);
  const [providerAccessLevels, setProviderAccessLevels] = useState<Record<ProfileProvider, "public" | "private">>({
    github: "public",
    gitlab: "public",
  });
  const [backendConnectedProviders, setBackendConnectedProviders] = useState<ProfileProvider[]>([]);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteDialogError, setDeleteDialogError] = useState<string | null>(
    null,
  );
  const sidebarCopy = getSidebarCopy(locale);
  const requestedProfileLoadRef = useRef(false);
  const overviewCardRef = useRef<HTMLElement | null>(null);
  const optimisticAvatarUrlRef = useRef<string | null>(null);
  const feedbackToastIdRef = useRef<string | number | null>(null);
  const [previewHighlighted, setPreviewHighlighted] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [optimisticAvatarUrl, setOptimisticAvatarUrl] = useState<string | null>(
    null,
  );
  const displayedAvatarImage = optimisticAvatarUrl ?? image;

  const hasResolvedBackendProfile =
    userId.trim().length > 0 ||
    personal.displayName.trim().length > 0 ||
    personal.email.trim().length > 0 ||
    createdAt !== null ||
    linkedProviders.length > 0;
  const showInitialLoadingState =
    (!hasLoadedProfile || loadingProfile) && !hasResolvedBackendProfile;
  const personalDirty =
    JSON.stringify(personal) !== JSON.stringify(savedPersonal);
  const localeDirty =
    JSON.stringify(localeForm) !== JSON.stringify(savedLocaleForm);
  const effectiveLinkedProviders = Array.from(
    new Set([...linkedProviders, ...backendConnectedProviders]),
  );
  const accounts = buildConnectedAccounts(effectiveLinkedProviders, providerAccessLevels);
  const connectedCount = accounts.filter((account) => account.connected).length;
  const displayProfileName =
    personal.displayName.trim() ||
    joinNonEmpty([personal.firstName, personal.lastName], " ") ||
    sidebarCopy.common.a8sUser;
  const displayProfileEmail =
    personal.email.trim() || sidebarCopy.common.signedInUser;
  const profileStrength = Math.round(
    (Object.values(personal).filter((value) => value.trim().length > 0).length /
      Object.keys(personal).length) *
      100,
  );
  const memberSince = formatMemberSince(createdAt);
  const profileHeadline =
    personal.bio.trim() ||
    "Add a short bio so this profile reads clearly across workspace flows.";
  const locationLabel =
    joinNonEmpty([localeForm.city, localeForm.country], ", ") ||
    "Location not set";
  const localeCode = localeForm.language === "Khmer" ? "KH" : "EN";
  const providerSummary =
    connectedCount === 0
      ? "No repository providers linked yet"
      : connectedCount === accounts.length
        ? "All repository providers are linked"
        : `${connectedCount} of ${accounts.length} providers linked`;
  const overviewRows = [
    ["Account ID", userId ? shortenValue(userId) : "Not available"],
    ["Member since", createdAt ? memberSince : "Not available"],
    ["Location", locationLabel],
    ["Timezone", localeForm.timezone],
    ["Date format", localeForm.dateFormat],
  ] as const;
  const readinessItems = [
    {
      title: "Identity details",
      description:
        profileStrength >= 85
          ? "Core profile fields are filled in and ready for the rest of the platform."
          : "Add a few more personal details so your workspace identity looks complete.",
    },
    {
      title: "Provider access",
      description: providerSummary,
    },
    {
      title: "Locale preferences",
      description: `${localeForm.language} with ${localeForm.dateFormat} in ${localeForm.timezone}.`,
    },
    {
      title: "Avatar status",
      description: displayedAvatarImage
        ? "A custom avatar is active for this profile."
        : "The profile is still using generated initials, which is okay to keep.",
    },
  ] as const;
  const identityTags = [
    { icon: UserRound, label: personal.displayName },
    personal.email ? { icon: Mail, label: personal.email } : null,
    personal.department
      ? { icon: Building2, label: personal.department }
      : null,
    { icon: Languages, label: localeForm.language, tone: "accent" as const },
    locationLabel !== "Location not set"
      ? { icon: MapPin, label: locationLabel }
      : null,
  ].filter(Boolean) as Array<{
    icon: LucideIcon;
    label: string;
    tone?: "default" | "accent" | "success";
  }>;

  const dismissFeedbackToast = useCallback(() => {
    if (feedbackToastIdRef.current !== null) {
      toast.dismiss(feedbackToastIdRef.current);
      feedbackToastIdRef.current = null;
    }
  }, []);

  const clearOptimisticAvatarPreview = useCallback(() => {
    if (optimisticAvatarUrlRef.current) {
      URL.revokeObjectURL(optimisticAvatarUrlRef.current);
      optimisticAvatarUrlRef.current = null;
    }

    setOptimisticAvatarUrl(null);
    dispatch(setProfileAvatarPreview(null));
  }, [dispatch]);


  const showFeedback = useCallback(
    (nextFeedback: FeedbackState) => {
      if (!nextFeedback) {
        dismissFeedbackToast();
        return;
      }

      dismissFeedbackToast();

      if (nextFeedback.tone === "error") {
        toast.error(nextFeedback.text, {
          description: nextFeedback.tone === "error" ? "Update failed" : "Saved",
          duration: 5000,
        });
      } else {
        toast.success(nextFeedback.text, {
          description: "Saved",
          duration: 3200,
        });
      }

    },
    [dismissFeedbackToast],
  );

  useEffect(() => {
    if (
      (hasLoadedProfile && !loadedFromCache && !requiresReauth) ||
      requestedProfileLoadRef.current
    ) {
      return;
    }

    requestedProfileLoadRef.current = true;
    let active = true;

    async function loadProfile() {
      const result = await dispatch(loadCurrentProfile(cacheUserId));

      if (!active) {
        return;
      }

      if (!result.ok) {
        if (result.message) {
          showFeedback({
            tone: "error",
            text: result.message,
          });
        }
        return;
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [
    cacheUserId,
    dispatch,
    hasLoadedProfile,
    loadedFromCache,
    requiresReauth,
    showFeedback,
  ]);

  const refreshProviderStates = useCallback(async () => {
    const providers: ProfileProvider[] = ["github", "gitlab"];
    const entries = await Promise.all(
      providers.map(async (provider) => {
        const result = await getCurrentProfileProviderAccess(provider);
        const connected = Boolean(result.ok && result.data?.status === "ready");
        const access =
          result.ok && result.data?.accessLevel === "private" ? "private" : "public";
        return { provider, connected, access } as const;
      }),
    );

    setBackendConnectedProviders(
      entries.filter((e) => e.connected).map((e) => e.provider),
    );
    setProviderAccessLevels({
      github: entries.find((e) => e.provider === "github")?.access ?? "public",
      gitlab: entries.find((e) => e.provider === "gitlab")?.access ?? "public",
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (!code) {
      return;
    }

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("code");
    cleanUrl.searchParams.delete("state");
    window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);

    void (async () => {
      setActiveProviderAction("gitlab");
      try {
        const res = await fetch("/api/git-integrations/gitlab", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            redirectUri: `${window.location.origin}/profile`,
            accessLevel: "private",
          }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { message?: string } | null;
          showFeedback({
            tone: "error",
            text: body?.message || "Failed to complete GitLab connection.",
          });
          return;
        }
        await refreshProviderStates();
        showFeedback({ tone: "success", text: "Connected GitLab." });
      } finally {
        setActiveProviderAction(null);
      }
    })();
  }, [refreshProviderStates, showFeedback]);

  useEffect(() => {
    void refreshProviderStates();
  }, [linkedProviders, refreshProviderStates]);

  useEffect(() => {
    if (!previewHighlighted) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setPreviewHighlighted(false);
    }, 1800);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [previewHighlighted]);

  useEffect(() => {
    return () => {
      if (feedbackToastIdRef.current !== null) {
        toast.dismiss(feedbackToastIdRef.current);
        feedbackToastIdRef.current = null;
      }

      clearOptimisticAvatarPreview();
    };
  }, [clearOptimisticAvatarPreview]);

  useEffect(() => {
    if (!optimisticAvatarUrl || uploadingAvatar || !image) {
      return undefined;
    }

    let cancelled = false;
    const nextImage = new window.Image();

    nextImage.onload = () => {
      if (!cancelled) {
        clearOptimisticAvatarPreview();
      }
    };

    nextImage.onerror = () => {
      if (cancelled) {
        return;
      }

      window.setTimeout(() => {
        if (!cancelled) {
          clearOptimisticAvatarPreview();
        }
      }, 180);
    };

    nextImage.src = image;

    return () => {
      cancelled = true;
    };
  }, [clearOptimisticAvatarPreview, image, optimisticAvatarUrl, uploadingAvatar]);

  useEffect(() => {
    if (!avatarPreviewOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAvatarPreviewOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [avatarPreviewOpen]);

  function updatePersonal<K extends keyof PersonalFormState>(
    key: K,
    value: PersonalFormState[K],
  ) {
    dispatch(
      setProfilePersonalField({
        key,
        value,
      }),
    );
  }

  function updateLocale<K extends keyof LocaleFormState>(
    key: K,
    value: LocaleFormState[K],
  ) {
    dispatch(
      setProfileLocaleField({
        key,
        value,
      }),
    );
  }

  async function redirectToProfileSignIn(message?: string) {
    showFeedback({
      tone: "error",
      text:
        message || "Your profile session expired. Redirecting to sign in again.",
    });
    await signInWithKeycloak("/profile");
  }

  async function handleSavePersonal() {
    const result = await dispatch(saveCurrentProfile("personal"));

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn();
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to save the current profile.",
      });
      return;
    }

    showFeedback({
      tone: "success",
      text: "Personal details saved.",
      previewable: true,
      previewTarget: "overview",
    });
  }

  function handleDiscardPersonal() {
    dispatch(discardProfilePersonalChanges());
  }

  async function handleSaveLocale() {
    const result = await dispatch(saveCurrentProfile("locale"));

    if (!result.ok || !result.data) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn();
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to save locale settings.",
      });
      return;
    }

    setLocale(toLocaleValue(result.data.locale.language));
    showFeedback({
      tone: "success",
      text: "Locale settings saved.",
      previewable: true,
      previewTarget: "overview",
    });
  }

  function handleDiscardLocale() {
    dispatch(discardProfileLocaleChanges());
  }

  async function handleAvatarSelection(file: File | null) {
    if (!file) {
      return;
    }

    if (!ALLOWED_PROFILE_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_PROFILE_AVATAR_TYPES)[number])) {
      showFeedback({
        tone: "error",
        text: "Avatar images must be JPEG, PNG, or WebP.",
      });
      return;
    }

    if (file.size > MAX_PROFILE_AVATAR_SIZE_BYTES) {
      showFeedback({
        tone: "error",
        text: "Avatar image is too large. Choose a file 2 MB or smaller.",
      });
      return;
    }

    clearOptimisticAvatarPreview();
    const localPreviewUrl = URL.createObjectURL(file);
    optimisticAvatarUrlRef.current = localPreviewUrl;
    setOptimisticAvatarUrl(localPreviewUrl);
    dispatch(setProfileAvatarPreview(localPreviewUrl));

    const result = await dispatch(uploadProfileAvatar(file));

    if (!result.ok) {
      clearOptimisticAvatarPreview();
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn(
          "Your profile session expired. Redirecting to sign in again before updating your avatar.",
        );
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to upload the avatar image.",
      });
      return;
    }

    showFeedback({
      tone: "success",
      text: "Avatar updated.",
      previewable: true,
      previewTarget: "avatar",
    });
  }

  async function handleDeleteAvatar() {
    setAvatarPreviewOpen(false);
    clearOptimisticAvatarPreview();
    const result = await dispatch(deleteProfileAvatar());

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn(
          "Your profile session expired. Redirecting to sign in again before removing your avatar.",
        );
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || "Failed to delete the avatar image.",
      });
      return;
    }

    showFeedback({
      tone: "success",
      text: "Avatar removed.",
      previewable: true,
      previewTarget: "overview",
    });
  }

  async function handleProviderLink(provider: ProfileProvider, accessLevel: "public" | "private") {
    setActiveProviderAction(provider);

    const currentAccount = accounts.find((account) => account.id === provider);

    if (!currentAccount) {
      setActiveProviderAction(null);
      return;
    }

    if (!currentAccount.connected || accessLevel !== currentAccount.accessLevel) {
      const result = await beginCurrentProfileProviderLink(provider, accessLevel);

      if (!result.ok || !result.data?.url) {
        if (isProfileSessionExpiredResult(result)) {
          await redirectToProfileSignIn();
          setActiveProviderAction(null);
          return;
        }

        showFeedback({
          tone: "error",
          text: result.message || `Failed to connect ${currentAccount.label}.`,
        });
        setActiveProviderAction(null);
        return;
      }

      window.location.assign(result.data.url);
      return;
    }

    setActiveProviderAction(null);
  }

  async function handleProviderAction(provider: ProfileProvider) {
    const currentAccount = accounts.find((account) => account.id === provider);

    if (!currentAccount) {
      setActiveProviderAction(null);
      return;
    }

    if (!currentAccount.connected) {
      void handleProviderLink(provider, "private");
      return;
    }

    setActiveProviderAction(provider);

    const result = await disconnectCurrentProfileProvider(provider);

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        await redirectToProfileSignIn();
        setActiveProviderAction(null);
        return;
      }

      showFeedback({
        tone: "error",
        text: result.message || `Failed to disconnect ${currentAccount.label}.`,
      });
      setActiveProviderAction(null);
      return;
    }

    const refreshedProfile = await dispatch(loadCurrentProfile(cacheUserId));

    if (!refreshedProfile.ok) {
      if (isProfileSessionExpiredResult(refreshedProfile)) {
        await redirectToProfileSignIn();
        setActiveProviderAction(null);
        return;
      }

      showFeedback({
        tone: "error",
        text:
          refreshedProfile.message ||
          `Disconnected ${currentAccount.label}, but failed to refresh the profile state.`,
      });
      setActiveProviderAction(null);
      return;
    }

    showFeedback({
      tone: "success",
      text: `${currentAccount.label} disconnected.`,
      previewable: true,
      previewTarget: "overview",
    });
    setActiveProviderAction(null);
  }

  async function handleDeleteAccount() {
    setDeleteDialogError(null);
    setDeleteDialogOpen(true);
  }

  function handleDeleteDialogClose() {
    if (deletingAccount) {
      return;
    }

    setDeleteDialogOpen(false);
    setDeleteDialogError(null);
  }

  async function handleDeleteDialogConfirm() {
    if (requiresReauth) {
      await signInWithKeycloak("/profile");
      return;
    }

    setDeletingAccount(true);
    setDeleteDialogError(null);

    const result = await deactivateCurrentProfileAccount();

    if (!result.ok) {
      if (isProfileSessionExpiredResult(result)) {
        setDeletingAccount(false);
        setDeleteDialogError(
          "Your profile session expired. Sign in again to finish deactivating this account.",
        );
        await redirectToProfileSignIn();
        return;
      }

      const errorMessage =
        result.message || "Failed to deactivate the current account.";
      setDeleteDialogError(errorMessage);
      showFeedback({
        tone: "error",
        text: errorMessage,
      });
      setDeletingAccount(false);
      return;
    }

    dispatch(resetProfileState());
    await signOutCompletely("/home");
  }


  return (
    <section
      className="grid"
      style={{
        gap: "clamp(18px, 2.6vw, 24px)",
        marginTop: "clamp(12px, 2vw, 24px)",
      }}
    >
      <article
        ref={overviewCardRef}
        className="grid gap-4.5"
        style={{
          padding: "clamp(20px, 2.8vw, 24px)",
          ...dashboardGlassCardStyle,
          transition: "box-shadow 0.28s ease, border-color 0.28s ease, transform 0.28s ease",
          border: previewHighlighted
            ? "1px solid color-mix(in srgb, var(--dashboard-accent) 42%, var(--dashboard-border) 58%)"
            : dashboardGlassCardStyle.border,
          boxShadow: previewHighlighted
            ? "0 0 0 1px color-mix(in srgb, var(--dashboard-accent) 24%, transparent), 0 10px 26px color-mix(in srgb, var(--dashboard-accent) 14%, transparent)"
            : dashboardGlassCardStyle.boxShadow,
          transform: previewHighlighted ? "translateY(-1px)" : "translateY(0)",
        }}
      >
        {showInitialLoadingState ? (
          <div className="grid gap-4.5">
            <div
              className="flex items-center gap-5 flex-wrap"
            >
              <div className="grid gap-4 min-w-0" style={{ flex: "1 1 min(100%, 420px)" }}>
                <div className="flex items-center gap-4 flex-wrap">
                  <div
                    className="w-22 h-22"
                    style={{
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: dashboardInsetBackground,
                    }}
                  />

                  <div
                    className="grid gap-2.5 min-w-0"
                    style={{
                      flex: "1 1 280px",
                    }}
                  >
                    <LoadingBlock width={110} height={12} />
                    <LoadingBlock
                      width="min(280px, 72%)"
                      height={30}
                      radius={12}
                    />
                    <LoadingBlock width="100%" height={14} />
                    <LoadingBlock width="82%" height={14} />
                    <LoadingBlock width="58%" height={13} />
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <LoadingBlock width={120} height={38} radius={12} />
                  <LoadingBlock width={92} height={38} radius={12} />
                  <LoadingBlock width={112} height={34} radius={999} />
                </div>
              </div>

              <div className="grid gap-3">
                <div className="flex items-center justify-between gap-3.5 flex-wrap">
                  <div
                    className="grid gap-2"
                    style={{
                      flex: "1 1 180px",
                    }}
                  >
                    <LoadingBlock width={84} height={12} />
                    <LoadingBlock width={170} height={24} radius={12} />
                    <LoadingBlock width="100%" height={14} />
                    <LoadingBlock width="76%" height={14} />
                  </div>
                  <div
                    className="w-31.5 h-31.5 rounded-full"
                    style={{
                      border: "1px solid var(--dashboard-border)",
                      background: dashboardInsetBackground,
                    }}
                  />
                </div>

                <div className="grid gap-2">
                  <LoadingBlock width="100%" height={10} radius={999} />
                  <LoadingBlock width={150} height={12} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2.5 flex-wrap">
              <p
                className="type-body-sm m-0"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                Loading profile data from backend...
              </p>
            </div>
          </div>
        ) : (
          <>
            <div
              className="flex items-center gap-5 flex-wrap"
            >
              <div className="grid gap-4 min-w-0" style={{ flex: "1 1 min(100%, 420px)" }}>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="grid gap-3 justify-items-center">
                    <button
                      type="button"
                      onClick={() => {
                        if (displayedAvatarImage) {
                          setAvatarPreviewOpen(true);
                          return;
                        }

                        avatarInputRef.current?.click();
                      }}
                      style={{
                        appearance: "none",
                        border: "none",
                        background: "transparent",
                        padding: 0,
                        margin: 0,
                        display: "grid",
                        gap: 10,
                        justifyItems: "center",
                        cursor: displayedAvatarImage ? "zoom-in" : "pointer",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          borderRadius: borderRadius.xl,
                          width: 96,
                          height: 96,
                          overflow: "hidden",
                          border:
                            "1px solid color-mix(in srgb, var(--dashboard-accent) 22%, var(--dashboard-border) 78%)",
                          background:
                            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
                          boxShadow:
                            "0 10px 24px color-mix(in srgb, var(--dashboard-shadow) 26%, transparent)",
                        }}
                      >
                        <Avatar
                          name={displayProfileName}
                          image={displayedAvatarImage}
                          size={96}
                        />
                      </span>
                      <span
                        className="type-caption"
                        style={{
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        <LocalizedText
                          text={
                            displayedAvatarImage
                              ? uploadingAvatar
                                ? "Uploading preview..."
                                : "Click to preview"
                              : "Click to upload"
                          }
                        />
                      </span>
                    </button>
                    <input
                      className="hidden"
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const selectedFile = event.target.files?.[0] || null;
                        void handleAvatarSelection(selectedFile);
                        event.currentTarget.value = "";
                      }}
                    />
                  </div>

                  <div className="grid gap-2.5 min-w-0 max-w-140">
                    <div className="grid gap-1.5">
                      <span
                        className="type-caption uppercase"
                        style={{
                          color: "var(--dashboard-muted)",
                          letterSpacing: "0.08em",
                        }}
                      >
                        <LocalizedText text="Profile overview" />
                      </span>
                      <h2
                        className="type-body-strong m-0"
                        style={{
                          color: "var(--dashboard-text)",
                          fontSize: "clamp(28px, 3.8vw, 34px)",
                          lineHeight: 1,
                          letterSpacing: "-0.03em",
                        }}
                      >
                        <LocalizedText text={displayProfileName} />
                      </h2>
                      <p
                        className="type-body-sm m-0 max-w-140"
                        style={{
                          color: "var(--dashboard-muted-strong)",
                        }}
                      >
                        <LocalizedText text={profileHeadline} />
                      </p>
                    </div>

                    <div className="grid gap-1">
                      <p
                        className="type-body-sm m-0"
                        style={{
                          color: "var(--dashboard-text)",
                        }}
                      >
                        <LocalizedText text={displayProfileEmail} />
                      </p>
                      <p
                        className="type-body-sm m-0"
                        style={{
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        <LocalizedText
                          text={`${locationLabel} · Member since ${createdAt ? memberSince : "Not available"}`}
                        />
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    className="min-h-9.5"
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar || deletingAvatar}
                    style={{
                      ...dashboardSecondaryButtonStyle,
                      padding: "0 14px",
                      cursor:
                        uploadingAvatar || deletingAvatar
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    <LocalizedText
                      text={
                        uploadingAvatar
                          ? "Uploading..."
                          : displayedAvatarImage
                            ? "Replace avatar"
                            : "Upload avatar"
                      }
                    />
                  </button>
                  {displayedAvatarImage ? (
                    <button
                      className="min-h-9.5"
                      type="button"
                      onClick={() => void handleDeleteAvatar()}
                      disabled={uploadingAvatar || deletingAvatar}
                      style={{
                        ...dashboardSecondaryButtonStyle,
                        padding: "0 14px",
                        border:
                          "1px solid color-mix(in srgb, var(--primary) 24%, var(--dashboard-border) 76%)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel) 92%, var(--primary) 8%)",
                        color: "var(--dashboard-text)",
                        cursor:
                          uploadingAvatar || deletingAvatar
                            ? "not-allowed"
                            : "pointer",
                      }}
                    >
                      <LocalizedText
                        text={deletingAvatar ? "Removing..." : "Remove"}
                      />
                    </button>
                  ) : null}
                  <span
                    className="min-h-9.5"
                    style={{
                      ...dashboardPillStyle,
                      padding: "0 14px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Languages size={15} />
                    {localeForm.language} · {localeCode}
                  </span>
                </div>
              </div>

              <div className="grid gap-3 self-stretch" style={{ flex: "1 1 260px" }}>
                <div className="flex items-center justify-between gap-3.5 flex-wrap">
                  <div className="grid gap-1.5 max-w-65">
                    <span
                      className="type-caption uppercase"
                      style={{
                        color: "var(--dashboard-muted)",
                        letterSpacing: "0.08em",
                      }}
                    >
                      <LocalizedText text="Readiness" />
                    </span>
                    <h3
                      className="type-body-strong m-0"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 20,
                      }}
                    >
                      <LocalizedText text="Profile readiness" />
                    </h3>
                    <p
                      className="type-body-sm m-0"
                      style={{
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      <LocalizedText text={providerSummary} />
                    </p>
                  </div>

                  <ProfileReadinessRing value={profileStrength} />
                </div>

                <div className="grid gap-2">
                  <div
                    className="h-2.5 rounded-full overflow-hidden"
                    style={{
                      background:
                        "color-mix(in srgb, var(--dashboard-panel) 84%, var(--dashboard-border) 16%)",
                    }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${profileStrength}%`,
                        background:
                          "linear-gradient(90deg, var(--primary), var(--secondary))",
                        boxShadow: "0 3px 8px rgb(255 106 24 / 0.14)",
                      }}
                    />
                  </div>
                  <span
                    className="type-caption"
                    style={{
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    <LocalizedText
                      text={`${connectedCount} connected · ${localeForm.language} selected`}
                    />
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2.5 flex-wrap">
              <div className="flex gap-2 flex-wrap">
                {loadingProfile ? (
                  <p
                    className="type-body-sm m-0 self-center"
                    style={{
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    <LocalizedText text="Refreshing saved profile..." />
                  </p>
                ) : null}
              </div>

              <div className="flex gap-2 flex-wrap">
                {[
                  ["#profile-personal", "Personal info"],
                  ["#profile-address", "Address & locale"],
                  ["#profile-connected", "Connected accounts"],
                  ["#profile-security", "Security"],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={(e) => {
                      e.preventDefault();
                      const target = document.querySelector(href);
                      if (target) {
                        target.scrollIntoView({ behavior: "smooth" });
                        window.history.pushState(null, "", href);
                      }
                    }}
                    style={{
                      ...dashboardPillStyle,
                    }}
                  >
                    {renderLocalizedNode(label)}
                  </a>
                ))}
              </div>
            </div>
          </>
        )}
      </article>

      {showInitialLoadingState ? (
        <div
          className="grid"
          style={{
            gap: "clamp(18px, 2.5vw, 24px)",
          }}
        >
          <div
            style={{
              padding: "clamp(20px, 2.8vw, 24px)",
              ...dashboardGlassCardStyle,
            }}
          >
            <p
              className="type-body-sm m-0"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              <LocalizedText text="Loading profile forms and connected account state..." />
            </p>
          </div>
        </div>
      ) : (
        <div
          className="flex flex-wrap items-start"
          style={{
            gap: "clamp(18px, 2.5vw, 24px)",
          }}
        >
          <div
            className="min-w-0 grid"
            style={{
              flex: "1 1 760px",
              gap: "clamp(18px, 2.4vw, 22px)",
            }}
          >
            <SectionCard
              id="profile-personal"
              icon={UserRound}
              eyebrow="Profile details"
              title="Personal information"
              description="The details teammates, dashboards, and connected services will recognize first."
              actions={
                <SectionButtons
                  dirty={personalDirty}
                  onDiscard={handleDiscardPersonal}
                  onSave={handleSavePersonal}
                  saving={savingPersonal}
                />
              }
            >
              <div
                className="grid gap-4"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                }}
              >
                <Field label="First name">
                  <TextInput
                    value={personal.firstName}
                    onChange={(value) => updatePersonal("firstName", value)}
                    placeholder="e.g. Jane"
                  />
                </Field>
                <Field label="Last name">
                  <TextInput
                    value={personal.lastName}
                    onChange={(value) => updatePersonal("lastName", value)}
                    placeholder="e.g. Doe"
                  />
                </Field>
                <Field label="Display name" full>
                  <TextInput
                    value={personal.displayName}
                    onChange={(value) => updatePersonal("displayName", value)}
                    placeholder="e.g. Jane D."
                  />
                </Field>
                <Field
                  label="Email address"
                  helper="Managed by Keycloak for this account."
                  full
                >
                  <TextInput
                    value={personal.email}
                    onChange={() => {}}
                    disabled
                  />
                </Field>
                <Field label="Job title">
                  <TextInput
                    value={personal.jobTitle}
                    onChange={(value) => updatePersonal("jobTitle", value)}
                    placeholder="e.g. Software Engineer"
                  />
                </Field>
                <Field label="Department">
                  <TextInput
                    value={personal.department}
                    onChange={(value) => updatePersonal("department", value)}
                    placeholder="e.g. Engineering"
                  />
                </Field>
                <Field label="Bio" full>
                  <TextAreaInput
                    value={personal.bio}
                    onChange={(value) => updatePersonal("bio", value)}
                    placeholder="Write a short bio..."
                  />
                </Field>
              </div>
            </SectionCard>

            <SectionCard
              id="profile-address"
              icon={MapPin}
              eyebrow="Address & locale"
              title="Address and locale"
              description="Keep your local preferences in one place so the interface and downstream flows stay consistent."
              actions={
                <SectionButtons
                  dirty={localeDirty}
                  onDiscard={handleDiscardLocale}
                  onSave={handleSaveLocale}
                  saving={savingLocale}
                />
              }
            >
              <div
                className="grid gap-4"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                }}
              >
                <Field label="City">
                  <TextInput
                    value={localeForm.city}
                    onChange={(value) => updateLocale("city", value)}
                    placeholder="e.g. Phnom Penh"
                  />
                </Field>
                <Field label="Country">
                  <TextInput
                    value={localeForm.country}
                    onChange={(value) => updateLocale("country", value)}
                    placeholder="e.g. Cambodia"
                  />
                </Field>
                <Field label="Timezone">
                  <SelectInput
                    value={localeForm.timezone}
                    onChange={(value) => updateLocale("timezone", value)}
                    options={localeOptions}
                  />
                </Field>
                <Field label="Language">
                  <SelectInput
                    value={localeForm.language}
                    onChange={(value) =>
                      updateLocale(
                        "language",
                        value as LocaleFormState["language"],
                      )
                    }
                    options={languageOptions}
                  />
                </Field>
                <Field label="Date format" full>
                  <SelectInput
                    value={localeForm.dateFormat}
                    onChange={(value) => updateLocale("dateFormat", value)}
                    options={dateFormatOptions}
                  />
                </Field>
              </div>
            </SectionCard>

            <SectionCard
              id="profile-connected"
              icon={Globe2}
              eyebrow="Connections"
              title="Connected accounts"
              description="These provider cards reflect live repository access status from the backend."
            >
              <div className="grid gap-3">
                {accounts.map((account) => (
                  <ConnectedAccountRow
                    key={account.id}
                    account={account}
                    busy={activeProviderAction === account.id}
                    disabled={deletingAccount}
                    onAccess={(provider) => void handleProviderLink(provider, "private")}
                    onAction={handleProviderAction}
                  />
                ))}
              </div>
            </SectionCard>

            <SectionCard
              id="profile-security"
              icon={ShieldCheck}
              eyebrow="Danger zone"
              title="Security actions"
              description="Deactivate your account now, keep it recoverable for 30 days, and let permanent deletion happen automatically after the grace period."
              tone="warning"
            >
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="grid gap-1.5 max-w-140">
                  <p
                    className="type-body-strong m-0"
                    style={{
                      color: "var(--dashboard-text)",
                    }}
                  >
                    <LocalizedText text="Session and account controls" />
                  </p>
                  <p
                    className="type-body-sm m-0"
                    style={{
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    <LocalizedText text="Signing out clears this device session. Deactivate account signs you out now and keeps recovery available for the next 30 days." />
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    className="min-h-10 type-button"
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deletingAccount || activeProviderAction !== null}
                    style={{
                      padding: "0 15px",
                      borderRadius: borderRadius.lg,
                      border:
                        "1px solid color-mix(in srgb, var(--primary) 28%, var(--dashboard-border) 72%)",
                      background: "transparent",
                      color: deletingAccount
                        ? "var(--dashboard-muted)"
                        : "#ffb28d",
                      cursor: deletingAccount ? "wait" : "pointer",
                      opacity: deletingAccount ? 0.7 : 1,
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Trash2 size={15} />
                      <LocalizedText text="Deactivate account" />
                    </span>
                  </button>
                  <DashboardSignOutButton compact />
                </div>
              </div>
            </SectionCard>
          </div>

          <aside
            className="min-w-[min(100%,300px)] grid self-start sticky top-23"
            style={{
              flex: "1 1 320px",
              gap: "clamp(18px, 2.4vw, 22px)",
            }}
          >
            <SectionCard
              id="profile-overview"
              icon={Activity}
              eyebrow="Account overview"
              title="Snapshot"
              description="A quick read on identity, preferences, and workspace readiness."
            >
              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                }}
              >
                <StatTile label="Profile" value={`${profileStrength}%`} />
                <StatTile label="Accounts" value={String(connectedCount)} />
                <StatTile label="Locale" value={localeCode} />
                <StatTile
                  label="Avatar"
                  value={displayedAvatarImage ? "Set" : "Auto"}
                />
              </div>

              <div className="grid gap-2.5">
                {overviewRows.map(([label, value]) => (
                  <OverviewRow key={label} label={label} value={value} />
                ))}
                <OverviewRow
                  label="Avatar"
                  value={
                    displayedAvatarImage
                      ? "Custom image uploaded"
                      : "Using generated initials"
                  }
                />
              </div>
            </SectionCard>

            <SectionCard
              id="profile-activity"
              icon={Sparkles}
              eyebrow="Readiness guide"
              title="What this profile says right now"
              description="Small live signals pulled from the actual profile, auth, and provider state."
            >
              <div className="grid gap-4.5">
                {readinessItems.map((item) => (
                  <ActivityRow
                    key={item.title}
                    title={item.title}
                    description={item.description}
                  />
                ))}
              </div>
            </SectionCard>

            <SectionCard
              id="profile-tags"
              icon={Mail}
              eyebrow="Quick references"
              title="Identity tags"
              description="A few small visual anchors instead of a busy badge wall."
            >
              <div className="flex flex-wrap gap-2.5">
                {identityTags.map((tag) => (
                  <SoftPill
                    key={tag.label}
                    icon={tag.icon}
                    label={tag.label}
                    tone={tag.tone}
                  />
                ))}
              </div>
            </SectionCard>
          </aside>
        </div>
      )}

      {avatarPreviewOpen && displayedAvatarImage ? (
        <ViewportPortal>
        <div
          className="fixed inset-0 z-[1010] grid p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Avatar preview"
          onClick={() => setAvatarPreviewOpen(false)}
          style={{
            placeItems: "center",
            background:
              "radial-gradient(circle at center, rgb(74 156 255 / 0.4) 0%, rgb(21 72 178 / 0.74) 36%, rgb(6 18 52 / 0.9) 100%)",
            backdropFilter: "blur(14px)",
          }}
        >
          <div
            className="grid gap-4 justify-items-center"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(100%, 520px)",
            }}
          >
            <button
              type="button"
              aria-label="Close avatar preview"
              onClick={() => setAvatarPreviewOpen(false)}
              style={{
                width: 40,
                height: 40,
                borderRadius: borderRadius.pill,
                border: "1px solid rgb(255 255 255 / 0.22)",
                background: "rgb(8 21 58 / 0.42)",
                color: "#eff6ff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                justifySelf: "end",
                boxShadow: "0 10px 24px rgb(8 18 46 / 0.24)",
              }}
            >
              <X size={18} />
            </button>

            <div
              style={{
                width: "min(100%, 430px)",
                aspectRatio: "1 / 1",
                borderRadius: 34,
                backgroundImage: `url(${displayedAvatarImage})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                boxShadow: "0 22px 60px rgb(8 18 46 / 0.42)",
              }}
            />

            <div
              className="grid gap-1 text-center"
              style={{
                color: "#dbeafe",
              }}
            >
              <span className="type-body-strong">
                <LocalizedText text={displayProfileName} />
              </span>
              <span
                className="type-caption"
                style={{
                  color: "rgb(191 219 254 / 0.86)",
                }}
              >
                <LocalizedText text="Avatar preview" />
              </span>
            </div>
          </div>
        </div>
        </ViewportPortal>
      ) : null}

      {deleteDialogOpen ? (
        <ViewportPortal>
        <div
          className="fixed inset-0 z-[1000] grid p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-delete-dialog-title"
          style={{
            placeItems: "center",
            background: "color-mix(in srgb, #080808 72%, transparent)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div
            className="w-[min(100%,460px)] grid gap-4"
            style={{
              padding: "22px 22px 20px",
              ...dashboardGlassCardStyle,
            }}
          >
            <div className="grid gap-2.5">
              <span
                className="type-eyebrow"
                style={{
                  color: "#ffb28d",
                }}
              >
                <LocalizedText text="Account Lifecycle" />
              </span>
              <h3
                className="type-card-title m-0"
                id="profile-delete-dialog-title"
                style={{
                  color: "var(--dashboard-text)",
                }}
              >
                {renderLocalizedNode(
                  requiresReauth
                    ? "Sign in again to deactivate account"
                    : "Deactivate account",
                )}
              </h3>
              <p
                className="type-body-sm m-0"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                {renderLocalizedNode(
                  requiresReauth
                    ? "Your Keycloak session is no longer active, so we need a fresh sign-in before this deactivation can continue."
                    : "This signs you out now, keeps the account recoverable for 30 days, and permanently deletes it after the grace period unless you recover it.",
                )}
              </p>
            </div>

            {deleteDialogError ? (
              <div
                className="type-body-sm"
                style={{
                  borderRadius: borderRadius.lg,
                  padding: "12px 14px",
                  border:
                    "1px solid color-mix(in srgb, var(--primary) 28%, var(--dashboard-border) 72%)",
                  background: "color-mix(in srgb, var(--primary) 12%, transparent)",
                  color: "#ffb28d",
                }}
              >
                <LocalizedText text={deleteDialogError} />
              </div>
            ) : null}

            <div className="flex justify-end gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={handleDeleteDialogClose}
                disabled={deletingAccount}
                style={{
                  ...dashboardSecondaryButtonStyle,
                  opacity: deletingAccount ? 0.7 : 1,
                  cursor: deletingAccount ? "wait" : "pointer",
                }}
              >
                <LocalizedText text="Cancel" />
              </button>
              <button
                type="button"
                onClick={handleDeleteDialogConfirm}
                disabled={deletingAccount}
                style={{
                  ...dashboardPrimaryButtonStyle,
                  opacity: deletingAccount ? 0.7 : 1,
                  cursor: deletingAccount ? "wait" : "pointer",
                }}
              >
                {renderLocalizedNode(
                  requiresReauth
                    ? "Sign in again"
                    : deletingAccount
                      ? "Deactivating..."
                      : "Deactivate now",
                )}
              </button>
            </div>
          </div>
        </div>
        </ViewportPortal>
      ) : null}
    </section>
  );
}
