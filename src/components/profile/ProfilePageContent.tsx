"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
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
import { useLocale } from "@/hooks/useLocale";
import type { AppLocale } from "@/types/i18n";
import { fontWeights, typography } from "@/styles/typography";

type PersonalFormState = {
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  jobTitle: string;
  department: string;
  bio: string;
};

type LocaleFormState = {
  city: string;
  country: string;
  timezone: string;
  language: "English" | "Khmer";
  dateFormat: string;
};

type ConnectedAccount = {
  id: "github" | "gitlab";
  label: string;
  subtitle: string;
  helper: string;
  connected: boolean;
};

type ProfilePageContentProps = {
  initialProfile: {
    userId: string;
    image?: string | null;
    personal: PersonalFormState;
    locale: LocaleFormState;
  };
};

const baseInputStyle: CSSProperties = {
  minHeight: 48,
  width: "100%",
  padding: "0 14px",
  borderRadius: 14,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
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

function toLocaleValue(language: LocaleFormState["language"]): AppLocale {
  return language === "Khmer" ? "KH" : "EN";
}

function Avatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  return (
    <div
      style={{
        width: 88,
        height: 88,
        minWidth: 88,
        borderRadius: 26,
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
            fontSize: 24,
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
        background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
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
        borderRadius: 24,
        border:
          tone === "warning"
            ? "1px solid color-mix(in srgb, #ff7a2f 26%, var(--dashboard-border) 74%)"
            : "1px solid var(--dashboard-border)",
        background:
          tone === "warning"
            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, #ff7a2f 10%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 94%, #ff7a2f 6%) 100%)"
            : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 34px var(--dashboard-shadow)",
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
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={baseInputStyle}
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
  options: string[];
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={baseInputStyle}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function SectionButtons({
  dirty,
  onDiscard,
  onSave,
}: {
  dirty: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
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
        disabled={!dirty}
        style={{
          minHeight: 40,
          padding: "0 15px",
          borderRadius: 14,
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel)",
          color: dirty ? "var(--dashboard-text)" : "var(--dashboard-muted)",
          cursor: dirty ? "pointer" : "not-allowed",
          ...typography.button,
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
        disabled={!dirty}
        style={{
          minHeight: 40,
          padding: "0 16px",
          border: "none",
          borderRadius: 14,
          backgroundImage: dirty
            ? "linear-gradient(135deg, var(--primary), var(--secondary))"
            : "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 44%, var(--dashboard-border) 56%), color-mix(in srgb, var(--dashboard-muted) 40%, var(--dashboard-border) 60%))",
          color: "#fff7ed",
          cursor: dirty ? "pointer" : "not-allowed",
          boxShadow: dirty ? "0 12px 24px rgb(255 106 24 / 0.16)" : "none",
          ...typography.button,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Save size={15} />
          Save changes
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
  onToggle,
}: {
  account: ConnectedAccount;
  onToggle: () => void;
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
        border: "1px solid var(--dashboard-border)",
        background:
          account.connected
            ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)"
            : "color-mix(in srgb, var(--dashboard-panel-soft) 76%, transparent)",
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
        onClick={onToggle}
        style={{
          minHeight: 40,
          padding: "0 16px",
          borderRadius: 14,
          border: "1px solid var(--dashboard-border)",
          background: account.connected ? "var(--dashboard-panel)" : "var(--dashboard-accent-soft)",
          color: account.connected ? "var(--dashboard-text)" : "var(--dashboard-accent)",
          cursor: "pointer",
          ...typography.button,
        }}
      >
        {account.connected ? "Disconnect" : "Connect"}
      </button>
    </div>
  );
}

export function ProfilePageContent({ initialProfile }: ProfilePageContentProps) {
  const { locale, setLocale } = useLocale();
  const localeLanguage = locale === "KH" ? "Khmer" : "English";

  const [savedPersonal, setSavedPersonal] = useState(initialProfile.personal);
  const [personal, setPersonal] = useState(initialProfile.personal);
  const [savedLocaleForm, setSavedLocaleForm] = useState<LocaleFormState>({
    ...initialProfile.locale,
    language: localeLanguage,
  });
  const [localeForm, setLocaleForm] = useState<LocaleFormState>({
    ...initialProfile.locale,
    language: localeLanguage,
  });
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([
    {
      id: "github",
      label: "GitHub",
      subtitle: "Repository access and deployment sync",
      helper: "Linked for project repository actions",
      connected: true,
    },
    {
      id: "gitlab",
      label: "GitLab",
      subtitle: "Mirror pipelines and fallback repository sync",
      helper: "Available to connect when GitLab integration is ready",
      connected: false,
    },
  ]);

  const personalDirty = JSON.stringify(personal) !== JSON.stringify(savedPersonal);
  const localeDirty = JSON.stringify(localeForm) !== JSON.stringify(savedLocaleForm);
  const connectedCount = accounts.filter((account) => account.connected).length;
  const profileStrength = Math.round(
    (Object.values(personal).filter((value) => value.trim().length > 0).length / Object.keys(personal).length) * 100,
  );

  function updatePersonal<K extends keyof PersonalFormState>(key: K, value: PersonalFormState[K]) {
    setPersonal((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateLocale<K extends keyof LocaleFormState>(key: K, value: LocaleFormState[K]) {
    setLocaleForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleSavePersonal() {
    setSavedPersonal(personal);
  }

  function handleDiscardPersonal() {
    setPersonal(savedPersonal);
  }

  function handleSaveLocale() {
    setSavedLocaleForm(localeForm);
    setLocale(toLocaleValue(localeForm.language));
  }

  function handleDiscardLocale() {
    setLocaleForm(savedLocaleForm);
  }

  function toggleAccount(id: ConnectedAccount["id"]) {
    setAccounts((current) =>
      current.map((account) =>
        account.id === id
          ? {
              ...account,
              connected: !account.connected,
              helper: !account.connected
                ? "Connected locally for profile preview"
                : "Available to connect when needed again",
            }
          : account,
      ),
    );
  }

  return (
    <section
      style={{
        display: "grid",
        gap: "clamp(18px, 2.6vw, 24px)",
      }}
    >
      <article
        style={{
          display: "grid",
          gap: 20,
          padding: "clamp(22px, 3.2vw, 28px)",
          borderRadius: 28,
          border: "1px solid var(--dashboard-border)",
          background:
            "radial-gradient(circle at top right, color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent) 0%, transparent 30%), linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow: "0 20px 40px var(--dashboard-shadow)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              flexWrap: "wrap",
            }}
          >
            <Avatar name={personal.displayName} image={initialProfile.image} />
            <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
              <div style={{ display: "grid", gap: 6 }}>
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  Account identity
                </span>
                <h2
                  style={{
                    ...typography.bodyStrong,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(28px, 4vw, 34px)",
                  }}
                >
                  {personal.displayName}
                </h2>
              </div>

              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {personal.jobTitle} • {personal.department}
              </p>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {personal.email}
              </p>

              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <SoftPill icon={KeyRound} label="Keycloak" tone="accent" />
                <SoftPill icon={ShieldCheck} label="Better Auth session" tone="success" />
                <SoftPill icon={Languages} label={localeForm.language} />
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(76px, 1fr))",
              gap: 12,
              width: "min(100%, 300px)",
            }}
          >
            <StatTile label="Strength" value={`${profileStrength}%`} />
            <StatTile label="Accounts" value={String(connectedCount)} />
            <StatTile label="Locale" value={localeForm.language === "Khmer" ? "KH" : "EN"} />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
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
                minHeight: 38,
                padding: "0 16px",
                borderRadius: 999,
                border: "1px solid var(--dashboard-border)",
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                color: "var(--dashboard-muted-strong)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                textDecoration: "none",
                ...typography.bodySm,
                fontWeight: fontWeights.medium,
              }}
            >
              {label}
            </a>
          ))}
        </div>
      </article>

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
            description="Core identity and workspace profile fields, structured like your reference but with a cleaner editing surface."
            actions={
              <SectionButtons
                dirty={personalDirty}
                onDiscard={handleDiscardPersonal}
                onSave={handleSavePersonal}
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
                helper="Seeded from the authenticated account email and ready to map to a backend profile record later."
                full
              >
                <TextInput
                  value={personal.email}
                  onChange={(value) => updatePersonal("email", value)}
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
            description="Keeps the same practical fields from your reference while tying language into the real app locale switch."
            actions={
              <SectionButtons
                dirty={localeDirty}
                onDiscard={handleDiscardLocale}
                onSave={handleSaveLocale}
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
                  options={[
                    "Asia/Phnom Penh (UTC+7)",
                    "Asia/Bangkok (UTC+7)",
                    "Asia/Singapore (UTC+8)",
                    "UTC",
                  ]}
                />
              </Field>
              <Field label="Language">
                <SelectInput
                  value={localeForm.language}
                  onChange={(value) => updateLocale("language", value as LocaleFormState["language"])}
                  options={["English", "Khmer"]}
                />
              </Field>
              <Field label="Date format" full>
                <SelectInput
                  value={localeForm.dateFormat}
                  onChange={(value) => updateLocale("dateFormat", value)}
                  options={["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]}
                />
              </Field>
            </div>
          </SectionCard>

          <SectionCard
            id="profile-connected"
            icon={Globe2}
            eyebrow="Connections"
            title="Connected accounts"
            description="A calmer account-link block with clear connection states and simple actions."
          >
            <div style={{ display: "grid", gap: 12 }}>
              {accounts.map((account) => (
                <ConnectedAccountRow
                  key={account.id}
                  account={account}
                  onToggle={() => toggleAccount(account.id)}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard
            id="profile-security"
            icon={ShieldCheck}
            eyebrow="Danger zone"
            title="Security actions"
            description="Sign out is live. Account deletion stays disabled until a real backend ownership flow exists."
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
                  Signing out clears your local session cookie. Delete account stays visible only as a future structure placeholder.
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
                  disabled
                  style={{
                    minHeight: 40,
                    padding: "0 15px",
                    borderRadius: 14,
                    border: "1px solid color-mix(in srgb, #ff7a2f 28%, var(--dashboard-border) 72%)",
                    background: "transparent",
                    color: "var(--dashboard-muted)",
                    cursor: "not-allowed",
                    ...typography.button,
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Trash2 size={15} />
                    Delete account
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
          }}
        >
          <SectionCard
            id="profile-overview"
            icon={Activity}
            eyebrow="Account overview"
            title="Snapshot"
            description="Compact stats and details for the currently authenticated profile."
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
              <StatTile label="Routes" value="5" />
              <StatTile label="Locale" value={localeForm.language === "Khmer" ? "KH" : "EN"} />
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              <OverviewRow label="Account ID" value={initialProfile.userId} />
              <OverviewRow label="Member since" value="Apr 2026" />
              <OverviewRow label="Plan" value="Workspace" />
              <OverviewRow label="Storage quota" value="1.4 GB" />
              <OverviewRow label="OAuth provider" value="Keycloak" />
              <OverviewRow label="Last login" value="Today" />
            </div>
          </SectionCard>

          <SectionCard
            id="profile-activity"
            icon={Sparkles}
            eyebrow="Recent activity"
            title="Recent activity"
            description="Short signals tied to the current profile and auth setup."
          >
            <div style={{ display: "grid", gap: 18 }}>
              <ActivityRow
                title="Authenticated through Keycloak"
                description="This profile is backed by the same Keycloak identity used across the dashboard."
              />
              <ActivityRow
                title="Session protected with Better Auth"
                description="The browser keeps only the app session cookie while provider tokens stay server-side."
              />
              <ActivityRow
                title="Locale options ready"
                description="English and Khmer are both available and map to the app locale context."
              />
              <ActivityRow
                title="Connected account block prepared"
                description="GitHub and GitLab rows are ready for real integration status when the backend is added."
              />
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
              <SoftPill icon={UserRound} label={personal.displayName} />
              <SoftPill icon={Mail} label={personal.email} />
              <SoftPill icon={Building2} label={personal.department} />
              <SoftPill icon={Languages} label={localeForm.language} tone="accent" />
              <SoftPill icon={MapPin} label={`${localeForm.city}, ${localeForm.country}`} />
            </div>
          </SectionCard>
        </aside>
      </div>
    </section>
  );
}
