"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Activity,
  BadgeCheck,
  Building2,
  Globe2,
  KeyRound,
  Languages,
  Mail,
  MapPin,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { DashboardSignOutButton } from "@/components/auth/DashboardSignOutButton";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useLocale } from "@/hooks/useLocale";
import { signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import {
  beginCurrentProfileProviderLink,
  deactivateCurrentProfileAccount,
  disconnectCurrentProfileProvider,
} from "@/lib/profile-client";
import { selectProfileState } from "@/store/selectors/profile-selectors";
import {
  deleteProfileAvatar,
  discardProfileLocaleChanges,
  discardProfilePersonalChanges,
  loadCurrentProfile,
  resetProfileState,
  saveCurrentProfile,
  setProfileLocaleField,
  setProfilePersonalField,
  uploadProfileAvatar,
} from "@/store/slices/profile-slice";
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
};

type FeedbackState = {
  tone: "success" | "error";
  text: string;
} | null;

const dashboardGlassBackground =
  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)";

const dashboardInsetBackground =
  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)";

const dashboardGlassCardStyle: CSSProperties = {
  border: "1px solid var(--dashboard-border)",
  background: dashboardGlassBackground,
  boxShadow: "0 16px 34px var(--dashboard-shadow)",
};

const dashboardSecondaryButtonStyle: CSSProperties = {
  minHeight: 40,
  padding: "0 16px",
  borderRadius: 14,
  border: "1px solid color-mix(in srgb, var(--dashboard-accent) 32%, var(--dashboard-border) 68%)",
  background: "var(--dashboard-panel)",
  color: "var(--dashboard-text)",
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
  border: "1px solid transparent",
  borderRadius: 14,
  backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
  color: "#fff7ed",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  textDecoration: "none",
  boxShadow: "0 12px 24px rgb(255 106 24 / 0.16)",
  ...typography.button,
};

const dashboardPillStyle: CSSProperties = {
  minHeight: 38,
  padding: "0 16px",
  borderRadius: 999,
  border: "1px solid var(--dashboard-border)",
  background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
  color: "var(--dashboard-muted-strong)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  textDecoration: "none",
  ...typography.bodySm,
  fontWeight: fontWeights.medium,
};

const baseInputStyle: CSSProperties = {
  minHeight: 48,
  width: "100%",
  padding: "0 14px",
  borderRadius: 14,
  border: "1px solid var(--dashboard-border)",
  background: dashboardInsetBackground,
  color: "var(--dashboard-text)",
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

function joinNonEmpty(values: Array<string | null | undefined>, separator: string) {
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

function buildConnectedAccounts(linkedProviders: ProfileProvider[]) {
  return ([
    {
      id: "github",
      label: "GitHub",
      subtitle: "Repository access and deployment sync",
      connected: linkedProviders.includes("github"),
    },
    {
      id: "gitlab",
      label: "GitLab",
      subtitle: "Mirror pipelines and fallback repository sync",
      connected: linkedProviders.includes("gitlab"),
    },
  ] as const).map((account) => ({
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
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius,
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        backgroundImage: image
          ? `url(${image})`
          : "radial-gradient(circle at 28% 28%, #ff995a 0%, #ff6a18 58%, #ff4d1f 100%)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: "#fff7ed",
        boxShadow: "0 16px 30px rgb(255 106 24 / 0.18)",
      }}
    >
      {image ? null : (
        <span
          style={{
            ...typography.bodyStrong,
            fontSize: Math.max(24, Math.round(size * 0.26)),
            fontWeight: fontWeights.extrabold,
            letterSpacing: "0.08em",
          }}
        >
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}

function MetricHighlight({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 6,
        padding: "16px 16px 15px",
        borderRadius: 18,
        border: "1px solid color-mix(in srgb, var(--dashboard-accent) 16%, var(--dashboard-border) 84%)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 88%, var(--dashboard-accent-soft) 12%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 94%, transparent) 100%)",
      }}
    >
      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...typography.bodyStrong,
          color: "var(--dashboard-text)",
          fontSize: 22,
        }}
      >
        {value}
      </span>
      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted-strong)",
        }}
      >
        {helper}
      </span>
    </div>
  );
}

function ProfileReadinessRing({
  value,
}: {
  value: number;
}) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const ringBackground = `conic-gradient(from 210deg, var(--primary) 0deg, var(--secondary) ${clampedValue * 3.6}deg, color-mix(in srgb, var(--dashboard-border) 88%, transparent) ${clampedValue * 3.6}deg, color-mix(in srgb, var(--dashboard-border) 88%, transparent) 360deg)`;

  return (
    <div
      style={{
        position: "relative",
        width: 126,
        height: 126,
        borderRadius: 999,
        background: ringBackground,
        display: "grid",
        placeItems: "center",
        boxShadow: "0 18px 34px rgb(255 106 24 / 0.14)",
      }}
    >
      <div
        style={{
          width: 96,
          height: 96,
          borderRadius: 999,
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          border: "1px solid color-mix(in srgb, var(--dashboard-border) 84%, white 16%)",
          background:
            "radial-gradient(circle at top, color-mix(in srgb, var(--dashboard-panel-soft) 96%, white 4%) 0%, var(--dashboard-panel) 100%)",
        }}
      >
        <div style={{ display: "grid", gap: 2 }}>
          <span
            style={{
              ...typography.bodyStrong,
              color: "var(--dashboard-text)",
              fontSize: 24,
              lineHeight: 1,
            }}
          >
            {clampedValue}%
          </span>
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Ready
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
  label: string;
  tone?: "default" | "accent" | "success";
}) {
  const palette =
    tone === "success"
      ? {
          text: "#76d48a",
          background: "color-mix(in srgb, #76d48a 14%, transparent)",
          border: "color-mix(in srgb, #76d48a 28%, var(--dashboard-border) 72%)",
        }
      : tone === "accent"
        ? {
            text: "var(--dashboard-accent)",
            background: "var(--dashboard-accent-soft)",
            border: "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
          }
        : {
            text: "var(--dashboard-muted-strong)",
            background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
            border: "var(--dashboard-border)",
          };

  return (
    <span
      style={{
        minHeight: 34,
        padding: "0 12px",
        borderRadius: 999,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.text,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        width: "fit-content",
        ...typography.caption,
        fontWeight: fontWeights.bold,
        lineHeight: 1,
      }}
    >
      <Icon size={14} />
      {label}
    </span>
  );
}

function StatTile({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 6,
        padding: "16px",
        borderRadius: 18,
        border: "1px solid var(--dashboard-border)",
        background: dashboardInsetBackground,
      }}
    >
      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...typography.bodyStrong,
          color: "var(--dashboard-text)",
          fontSize: 22,
        }}
      >
        {value}
      </span>
    </div>
  );
}

function LoadingBlock({
  width = "100%",
  height = 14,
  radius = 999,
}: {
  width?: CSSProperties["width"];
  height?: number;
  radius?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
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
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
  tone?: "default" | "warning";
}) {
  return (
    <section
      id={id}
      style={{
        display: "grid",
        gap: 18,
        padding: "clamp(20px, 3vw, 26px)",
        borderRadius: 22,
        border:
          tone === "warning"
            ? "1px solid color-mix(in srgb, #ff7a2f 26%, var(--dashboard-border) 74%)"
            : dashboardGlassCardStyle.border,
        background:
          tone === "warning"
            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, #ff7a2f 10%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 94%, #ff7a2f 6%) 100%)"
            : dashboardGlassBackground,
        boxShadow: dashboardGlassCardStyle.boxShadow,
        scrollMarginTop: 96,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              color: tone === "warning" ? "#ff9d74" : "var(--dashboard-accent)",
            }}
          >
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                display: "grid",
                placeItems: "center",
                border: "1px solid color-mix(in srgb, var(--dashboard-accent) 22%, var(--dashboard-border) 78%)",
                background:
                  tone === "warning"
                    ? "color-mix(in srgb, #ff7a2f 16%, transparent)"
                    : "var(--dashboard-accent-soft)",
              }}
            >
              <Icon size={16} />
            </span>
            <span
              style={{
                ...typography.caption,
                color: "var(--dashboard-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {eyebrow}
            </span>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <h2
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 20,
              }}
            >
              {title}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
                maxWidth: 640,
              }}
            >
              {description}
            </p>
          </div>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  helper,
  full = false,
  children,
}: {
  label: string;
  helper?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      style={{
        display: "grid",
        gap: 8,
        gridColumn: full ? "1 / -1" : undefined,
      }}
    >
      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
        }}
      >
        {label}
      </span>
      {children}
      {helper ? (
        <span
          style={{
            ...typography.caption,
            color: "var(--dashboard-muted)",
          }}
        >
          {helper}
        </span>
      ) : null}
    </label>
  );
}

function TextInput({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <input
      type="text"
      value={value}
      disabled={disabled}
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
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      rows={4}
      style={{
        ...baseInputStyle,
        minHeight: 124,
        padding: "14px",
        resize: "vertical",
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
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={baseInputStyle}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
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
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
      }}
    >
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
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <RotateCcw size={15} />
          Discard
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
          boxShadow: !disabled ? "0 12px 24px rgb(255 106 24 / 0.16)" : "none",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Save size={15} />
          {saving ? "Saving..." : "Save changes"}
        </span>
      </button>
    </div>
  );
}

function OverviewRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        paddingBottom: 10,
        borderBottom: "1px solid var(--dashboard-border)",
      }}
    >
      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...typography.bodySm,
          color: "var(--dashboard-text)",
          textAlign: "right",
          maxWidth: 190,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </span>
    </div>
  );
}

function ActivityRow({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr)",
        gap: 12,
        alignItems: "flex-start",
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: 999,
          background: "var(--dashboard-accent)",
          marginTop: 6,
          boxShadow: "0 0 0 5px color-mix(in srgb, var(--dashboard-accent) 14%, transparent)",
        }}
      />
      <div style={{ display: "grid", gap: 4 }}>
        <p
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 14,
          }}
        >
          {title}
        </p>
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
    </div>
  );
}

function ConnectedAccountRow({
  account,
  busy,
  disabled,
  onAction,
}: {
  account: ConnectedAccount;
  busy: boolean;
  disabled?: boolean;
  onAction: (provider: ProfileProvider) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        flexWrap: "wrap",
        padding: "16px 18px",
        borderRadius: 18,
        border: account.connected
          ? "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)"
          : "1px solid var(--dashboard-border)",
        background:
          account.connected
            ? dashboardInsetBackground
            : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 100%)",
        boxShadow: "0 12px 24px color-mix(in srgb, var(--dashboard-shadow) 72%, transparent)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          minWidth: 0,
        }}
      >
        <span
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            display: "grid",
            placeItems: "center",
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: account.connected ? "var(--dashboard-accent)" : "var(--dashboard-muted-strong)",
            flexShrink: 0,
          }}
        >
          {account.id === "github" ? <BadgeCheck size={18} /> : <Globe2 size={18} />}
        </span>
        <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              {account.label}
            </span>
            <SoftPill
              icon={account.connected ? BadgeCheck : Sparkles}
              label={account.connected ? "Connected" : "Available"}
              tone={account.connected ? "success" : "default"}
            />
          </div>
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {account.subtitle}
          </span>
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
            }}
          >
            {account.helper}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onAction(account.id)}
        disabled={busy || disabled}
        style={{
          ...(account.connected ? dashboardSecondaryButtonStyle : dashboardPrimaryButtonStyle),
          opacity: busy || disabled ? 0.7 : 1,
          cursor: busy || disabled ? "wait" : "pointer",
        }}
      >
        {busy
          ? account.connected
            ? "Disconnecting..."
            : "Connecting..."
          : account.actionLabel}
      </button>
    </div>
  );
}

export function ProfilePageContent() {
  const dispatch = useAppDispatch();
  const { setLocale } = useLocale();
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
    userId,
    image,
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
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [activeProviderAction, setActiveProviderAction] = useState<ProfileProvider | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteDialogError, setDeleteDialogError] = useState<string | null>(null);

  const hasResolvedBackendProfile =
    userId.trim().length > 0
    || personal.displayName.trim().length > 0
    || personal.email.trim().length > 0
    || createdAt !== null
    || linkedProviders.length > 0;
  const showInitialLoadingState = loadingProfile && !hasResolvedBackendProfile;
  const personalDirty = JSON.stringify(personal) !== JSON.stringify(savedPersonal);
  const localeDirty = JSON.stringify(localeForm) !== JSON.stringify(savedLocaleForm);
  const accounts = buildConnectedAccounts(linkedProviders);
  const connectedCount = accounts.filter((account) => account.connected).length;
  const profileStrength = Math.round(
    (Object.values(personal).filter((value) => value.trim().length > 0).length / Object.keys(personal).length) * 100,
  );
  const memberSince = formatMemberSince(createdAt);
  const profileHeadline = personal.bio.trim()
    || "Add a short bio so this profile reads clearly across workspace flows.";
  const locationLabel = joinNonEmpty([localeForm.city, localeForm.country], ", ") || "Location not set";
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
    ["Avatar", image ? "Custom image uploaded" : "Using generated initials"],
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
      description: image
        ? "A custom avatar is active for this profile."
        : "The profile is still using generated initials, which is okay to keep.",
    },
  ] as const;
  const identityTags = [
    { icon: UserRound, label: personal.displayName },
    personal.email ? { icon: Mail, label: personal.email } : null,
    personal.department ? { icon: Building2, label: personal.department } : null,
    { icon: Languages, label: localeForm.language, tone: "accent" as const },
    locationLabel !== "Location not set" ? { icon: MapPin, label: locationLabel } : null,
  ].filter(Boolean) as Array<{ icon: LucideIcon; label: string; tone?: "default" | "accent" | "success" }>;

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const result = await dispatch(loadCurrentProfile());

      if (!active) {
        return;
      }

      if (!result.ok) {
        if (result.message) {
          setFeedback({
            tone: "error",
            text: result.message,
          });
        }
        return;
      }

      setFeedback(null);
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [dispatch]);

  useEffect(() => {
    if (!feedback) {
      return undefined;
    }

    const timeoutId = window.setTimeout(
      () => setFeedback(null),
      feedback.tone === "error" ? 5000 : 3200,
    );

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [feedback]);

  function updatePersonal<K extends keyof PersonalFormState>(key: K, value: PersonalFormState[K]) {
    dispatch(
      setProfilePersonalField({
        key,
        value,
      }),
    );
  }

  function updateLocale<K extends keyof LocaleFormState>(key: K, value: LocaleFormState[K]) {
    dispatch(
      setProfileLocaleField({
        key,
        value,
      }),
    );
  }

  async function handleSavePersonal() {
    const result = await dispatch(saveCurrentProfile("personal"));

    if (!result.ok) {
      setFeedback({
        tone: "error",
        text: result.message || "Failed to save the current profile.",
      });
      return;
    }

    setFeedback({
      tone: "success",
      text: "Personal details saved.",
    });
  }

  function handleDiscardPersonal() {
    dispatch(discardProfilePersonalChanges());
  }

  async function handleSaveLocale() {
    const result = await dispatch(saveCurrentProfile("locale"));

    if (!result.ok || !result.data) {
      setFeedback({
        tone: "error",
        text: result.message || "Failed to save locale settings.",
      });
      return;
    }

    setLocale(toLocaleValue(result.data.locale.language));
    setFeedback({
      tone: "success",
      text: "Locale settings saved.",
    });
  }

  function handleDiscardLocale() {
    dispatch(discardProfileLocaleChanges());
  }

  async function handleAvatarSelection(file: File | null) {
    if (!file) {
      return;
    }

    const result = await dispatch(uploadProfileAvatar(file));

    if (!result.ok) {
      setFeedback({
        tone: "error",
        text: result.message || "Failed to upload the avatar image.",
      });
      return;
    }

    setFeedback({
      tone: "success",
      text: "Avatar updated.",
    });
  }

  async function handleDeleteAvatar() {
    const result = await dispatch(deleteProfileAvatar());

    if (!result.ok) {
      setFeedback({
        tone: "error",
        text: result.message || "Failed to delete the avatar image.",
      });
      return;
    }

    setFeedback({
      tone: "success",
      text: "Avatar removed.",
    });
  }

  async function handleProviderAction(provider: ProfileProvider) {
    setActiveProviderAction(provider);

    const currentAccount = accounts.find((account) => account.id === provider);

    if (!currentAccount) {
      setActiveProviderAction(null);
      return;
    }

    if (!currentAccount.connected) {
      const result = await beginCurrentProfileProviderLink(provider);

      if (!result.ok || !result.data?.url) {
        setFeedback({
          tone: "error",
          text: result.message || `Failed to connect ${currentAccount.label}.`,
        });
        setActiveProviderAction(null);
        return;
      }

      window.location.assign(result.data.url);
      return;
    }

    const result = await disconnectCurrentProfileProvider(provider);

    if (!result.ok) {
      setFeedback({
        tone: "error",
        text: result.message || `Failed to disconnect ${currentAccount.label}.`,
      });
      setActiveProviderAction(null);
      return;
    }

    const refreshedProfile = await dispatch(loadCurrentProfile());

    if (!refreshedProfile.ok) {
      setFeedback({
        tone: "error",
        text: refreshedProfile.message || `Disconnected ${currentAccount.label}, but failed to refresh the profile state.`,
      });
      setActiveProviderAction(null);
      return;
    }

    setFeedback({
      tone: "success",
      text: `${currentAccount.label} disconnected.`,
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
      if (result.status === 401) {
        setDeletingAccount(false);
        setDeleteDialogError("Your profile session expired. Sign in again to finish deactivating this account.");
        setFeedback({
          tone: "error",
          text: "Your profile session expired. Redirecting to sign in again.",
        });
        await signInWithKeycloak("/profile");
        return;
      }

      const errorMessage = result.message || "Failed to deactivate the current account.";
      setDeleteDialogError(errorMessage);
      setFeedback({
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
      style={{
        display: "grid",
        gap: "clamp(18px, 2.6vw, 24px)",
      }}
    >
      {feedback ? (
        <div
          style={{
            padding: "14px 16px",
            borderRadius: 18,
            border:
              feedback.tone === "error"
                ? "1px solid color-mix(in srgb, #ff7a2f 28%, var(--dashboard-border) 72%)"
                : "1px solid color-mix(in srgb, #76d48a 28%, var(--dashboard-border) 72%)",
            background:
              feedback.tone === "error"
                ? "color-mix(in srgb, #ff7a2f 12%, transparent)"
                : "color-mix(in srgb, #76d48a 12%, transparent)",
            color:
              feedback.tone === "error"
                ? "#ffb28d"
                : "#93ddb0",
            ...typography.bodySm,
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      <article
        style={{
          display: "grid",
          gap: 18,
          padding: "clamp(20px, 2.8vw, 24px)",
          borderRadius: 22,
          ...dashboardGlassCardStyle,
        }}
      >
        {showInitialLoadingState ? (
          <div
            style={{
              display: "grid",
              gap: 18,
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.45fr) minmax(260px, 0.95fr)",
                gap: 20,
                alignItems: "center",
              }}
            >
              <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 24,
                      border: "1px solid var(--dashboard-border)",
                      background: dashboardInsetBackground,
                    }}
                  />

                  <div style={{ display: "grid", gap: 10, minWidth: 0, flex: "1 1 280px" }}>
                    <LoadingBlock width={110} height={12} />
                    <LoadingBlock width="min(280px, 72%)" height={30} radius={12} />
                    <LoadingBlock width="100%" height={14} />
                    <LoadingBlock width="82%" height={14} />
                    <LoadingBlock width="58%" height={13} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <LoadingBlock width={120} height={38} radius={12} />
                  <LoadingBlock width={92} height={38} radius={12} />
                  <LoadingBlock width={112} height={34} radius={999} />
                </div>
              </div>

              <div style={{ display: "grid", gap: 12 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "grid", gap: 8, flex: "1 1 180px" }}>
                    <LoadingBlock width={84} height={12} />
                    <LoadingBlock width={170} height={24} radius={12} />
                    <LoadingBlock width="100%" height={14} />
                    <LoadingBlock width="76%" height={14} />
                  </div>
                  <div
                    style={{
                      width: 126,
                      height: 126,
                      borderRadius: 999,
                      border: "1px solid var(--dashboard-border)",
                      background: dashboardInsetBackground,
                    }}
                  />
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  <LoadingBlock width="100%" height={10} radius={999} />
                  <LoadingBlock width={150} height={12} />
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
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
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.45fr) minmax(260px, 0.95fr)",
                gap: 20,
                alignItems: "center",
              }}
            >
              <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gap: 12,
                      justifyItems: "center",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        placeItems: "center",
                        width: 88,
                        height: 88,
                        borderRadius: 24,
                        border: "1px solid color-mix(in srgb, var(--dashboard-accent) 16%, var(--dashboard-border) 84%)",
                        background: dashboardInsetBackground,
                        overflow: "hidden",
                      }}
                    >
                      <Avatar name={personal.displayName || "Profile"} image={image} size={88} />
                    </div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const selectedFile = event.target.files?.[0] || null;
                        void handleAvatarSelection(selectedFile);
                        event.currentTarget.value = "";
                      }}
                      style={{ display: "none" }}
                    />
                  </div>

                  <div style={{ display: "grid", gap: 10, minWidth: 0, maxWidth: 560 }}>
                    <div style={{ display: "grid", gap: 6 }}>
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                        }}
                      >
                        Profile overview
                      </span>
                      <h2
                        style={{
                          ...typography.bodyStrong,
                          margin: 0,
                          color: "var(--dashboard-text)",
                          fontSize: "clamp(28px, 3.8vw, 34px)",
                          lineHeight: 1,
                          letterSpacing: "-0.03em",
                        }}
                      >
                        {personal.displayName || "Profile not set"}
                      </h2>
                      <p
                        style={{
                          ...typography.bodySm,
                          margin: 0,
                          color: "var(--dashboard-muted-strong)",
                          maxWidth: 560,
                        }}
                      >
                        {profileHeadline}
                      </p>
                    </div>

                    <div style={{ display: "grid", gap: 4 }}>
                      <p
                        style={{
                          ...typography.bodySm,
                          margin: 0,
                          color: "var(--dashboard-text)",
                        }}
                      >
                        {personal.email || "No email saved yet"}
                      </p>
                      <p
                        style={{
                          ...typography.bodySm,
                          margin: 0,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        {locationLabel} · Member since {createdAt ? memberSince : "Not available"}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar || deletingAvatar}
                    style={{
                      ...dashboardSecondaryButtonStyle,
                      minHeight: 38,
                      padding: "0 14px",
                      borderRadius: 12,
                      cursor: uploadingAvatar || deletingAvatar ? "not-allowed" : "pointer",
                    }}
                  >
                    {uploadingAvatar ? "Uploading..." : image ? "Replace avatar" : "Upload avatar"}
                  </button>
                  {image ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteAvatar()}
                      disabled={uploadingAvatar || deletingAvatar}
                      style={{
                        ...dashboardSecondaryButtonStyle,
                        minHeight: 38,
                        padding: "0 14px",
                        borderRadius: 12,
                        border: "1px solid color-mix(in srgb, #ff7a2f 24%, var(--dashboard-border) 76%)",
                        background: "color-mix(in srgb, var(--dashboard-panel) 92%, #ff7a2f 8%)",
                        color: "var(--dashboard-text)",
                        cursor: uploadingAvatar || deletingAvatar ? "not-allowed" : "pointer",
                      }}
                    >
                      {deletingAvatar ? "Removing..." : "Remove"}
                    </button>
                  ) : null}
                  <span
                    style={{
                      ...dashboardPillStyle,
                      minHeight: 38,
                      padding: "0 14px",
                      borderRadius: 12,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Languages size={15} />
                    {localeForm.language} · {localeCode}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 12,
                  alignSelf: "stretch",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "grid", gap: 6, maxWidth: 260 }}>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                      }}
                    >
                      Readiness
                    </span>
                    <h3
                      style={{
                        ...typography.bodyStrong,
                        margin: 0,
                        color: "var(--dashboard-text)",
                        fontSize: 20,
                      }}
                    >
                      Profile readiness
                    </h3>
                    <p
                      style={{
                        ...typography.bodySm,
                        margin: 0,
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      {providerSummary}
                    </p>
                  </div>

                  <ProfileReadinessRing value={profileStrength} />
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      overflow: "hidden",
                      background: "color-mix(in srgb, var(--dashboard-panel) 84%, var(--dashboard-border) 16%)",
                    }}
                  >
                    <div
                      style={{
                        width: `${profileStrength}%`,
                        height: "100%",
                        borderRadius: 999,
                        background: "linear-gradient(90deg, var(--primary), var(--secondary))",
                        boxShadow: "0 10px 20px rgb(255 106 24 / 0.22)",
                      }}
                    />
                  </div>
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {connectedCount} connected · {localeForm.language} selected
                  </span>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                {loadingProfile ? (
                  <p
                    style={{
                      ...typography.bodySm,
                      margin: 0,
                      color: "var(--dashboard-muted)",
                      alignSelf: "center",
                    }}
                  >
                    Refreshing saved profile...
                  </p>
                ) : null}
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                {[
                  ["#profile-personal", "Personal info"],
                  ["#profile-address", "Address & locale"],
                  ["#profile-connected", "Connected accounts"],
                  ["#profile-security", "Security"],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    style={{
                      ...dashboardPillStyle,
                    }}
                  >
                    {label}
                  </a>
                ))}
              </div>
            </div>
          </>
        )}
      </article>

      {showInitialLoadingState ? (
        <div
          style={{
            display: "grid",
            gap: "clamp(18px, 2.5vw, 24px)",
          }}
        >
          <div
            style={{
              padding: "clamp(20px, 2.8vw, 24px)",
              borderRadius: 22,
              ...dashboardGlassCardStyle,
            }}
          >
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Loading profile forms and connected account state...
            </p>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "clamp(18px, 2.5vw, 24px)",
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              flex: "1 1 760px",
              minWidth: 0,
              display: "grid",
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
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  gap: 16,
                }}
              >
                <Field label="First name">
                  <TextInput
                    value={personal.firstName}
                    onChange={(value) => updatePersonal("firstName", value)}
                  />
                </Field>
                <Field label="Last name">
                  <TextInput
                    value={personal.lastName}
                    onChange={(value) => updatePersonal("lastName", value)}
                  />
                </Field>
                <Field label="Display name" full>
                  <TextInput
                    value={personal.displayName}
                    onChange={(value) => updatePersonal("displayName", value)}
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
                  />
                </Field>
                <Field label="Department">
                  <TextInput
                    value={personal.department}
                    onChange={(value) => updatePersonal("department", value)}
                  />
                </Field>
                <Field label="Bio" full>
                  <TextAreaInput
                    value={personal.bio}
                    onChange={(value) => updatePersonal("bio", value)}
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
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  gap: 16,
                }}
              >
                <Field label="City">
                  <TextInput
                    value={localeForm.city}
                    onChange={(value) => updateLocale("city", value)}
                  />
                </Field>
                <Field label="Country">
                  <TextInput
                    value={localeForm.country}
                    onChange={(value) => updateLocale("country", value)}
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
                    onChange={(value) => updateLocale("language", value as LocaleFormState["language"])}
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
              <div style={{ display: "grid", gap: 12 }}>
                {accounts.map((account) => (
                  <ConnectedAccountRow
                    key={account.id}
                    account={account}
                    busy={activeProviderAction === account.id}
                    disabled={deletingAccount}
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
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "grid", gap: 6, maxWidth: 560 }}>
                  <p
                    style={{
                      ...typography.bodyStrong,
                      margin: 0,
                      color: "var(--dashboard-text)",
                    }}
                  >
                    Session and account controls
                  </p>
                  <p
                    style={{
                      ...typography.bodySm,
                      margin: 0,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Signing out clears this device session. Deactivate account signs you out now and keeps recovery available for the next 30 days.
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deletingAccount || activeProviderAction !== null}
                    style={{
                      minHeight: 40,
                      padding: "0 15px",
                      borderRadius: 14,
                      border: "1px solid color-mix(in srgb, #ff7a2f 28%, var(--dashboard-border) 72%)",
                      background: "transparent",
                      color: deletingAccount ? "var(--dashboard-muted)" : "#ffb28d",
                      cursor: deletingAccount ? "wait" : "pointer",
                      opacity: deletingAccount ? 0.7 : 1,
                      ...typography.button,
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <Trash2 size={15} />
                      Deactivate account
                    </span>
                  </button>
                  <DashboardSignOutButton compact />
                </div>
              </div>
            </SectionCard>
          </div>

          <aside
            style={{
              flex: "0 1 320px",
              minWidth: "min(100%, 300px)",
              display: "grid",
              gap: "clamp(18px, 2.4vw, 22px)",
              alignSelf: "start",
              position: "sticky",
              top: 92,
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
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 12,
                }}
              >
                <StatTile label="Profile" value={`${profileStrength}%`} />
                <StatTile label="Accounts" value={String(connectedCount)} />
                <StatTile label="Locale" value={localeCode} />
                <StatTile label="Avatar" value={image ? "Set" : "Auto"} />
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                {overviewRows.map(([label, value]) => (
                  <OverviewRow key={label} label={label} value={value} />
                ))}
              </div>
            </SectionCard>

            <SectionCard
              id="profile-activity"
              icon={Sparkles}
              eyebrow="Readiness guide"
              title="What this profile says right now"
              description="Small live signals pulled from the actual profile, auth, and provider state."
            >
              <div style={{ display: "grid", gap: 18 }}>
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
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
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

      {deleteDialogOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-delete-dialog-title"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 120,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "color-mix(in srgb, #080808 72%, transparent)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div
            style={{
              width: "min(100%, 460px)",
              display: "grid",
              gap: 16,
              padding: "22px 22px 20px",
              borderRadius: 24,
              ...dashboardGlassCardStyle,
            }}
          >
            <div style={{ display: "grid", gap: 10 }}>
              <span
                style={{
                  ...typography.eyebrow,
                  color: "#ffb28d",
                }}
              >
                Account Lifecycle
              </span>
              <h3
                id="profile-delete-dialog-title"
                style={{
                  ...typography.cardTitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                }}
              >
                {requiresReauth ? "Sign in again to deactivate account" : "Deactivate account"}
              </h3>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {requiresReauth
                  ? "Your Keycloak session is no longer active, so we need a fresh sign-in before this deactivation can continue."
                  : "This signs you out now, keeps the account recoverable for 30 days, and permanently deletes it after the grace period unless you recover it."}
              </p>
            </div>

            {deleteDialogError ? (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 16,
                  border: "1px solid color-mix(in srgb, #ff7a2f 28%, var(--dashboard-border) 72%)",
                  background: "color-mix(in srgb, #ff7a2f 12%, transparent)",
                  color: "#ffb28d",
                  ...typography.bodySm,
                }}
              >
                {deleteDialogError}
              </div>
            ) : null}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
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
                Cancel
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
                {requiresReauth
                  ? "Sign in again"
                  : deletingAccount
                    ? "Deactivating..."
                    : "Deactivate now"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
