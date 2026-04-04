import {
  BadgeCheck,
  Globe2,
  KeyRound,
  LayoutDashboard,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { DashboardSignOutButton } from "@/components/auth/DashboardSignOutButton";
import { requireSession } from "@/lib/auth-session";
import { fontWeights, typography } from "@/styles/typography";

function getNameParts(name: string) {
  const parts = name
    .split(/\s+/)
    .filter(Boolean);

  return {
    firstName: parts[0] || "Not set yet",
    lastName: parts.slice(1).join(" ") || "Not set yet",
  };
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
    .slice(0, 2) || "A8";
}

function ProfileAvatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  return (
    <div
      style={{
        width: 84,
        height: 84,
        minWidth: 84,
        borderRadius: 28,
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        backgroundImage: image
          ? `url(${image})`
          : "radial-gradient(circle at 30% 30%, #ff8d4c 0%, #ff6a18 62%, #ff4d1f 100%)",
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

function ProfileBadge({
  icon: Icon,
  label,
  tone = "neutral",
}: {
  icon: typeof BadgeCheck;
  label: string;
  tone?: "neutral" | "success" | "accent";
}) {
  const colorMap = {
    neutral: {
      text: "var(--dashboard-muted-strong)",
      background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
      border: "var(--dashboard-border)",
    },
    success: {
      text: "#65c97b",
      background: "color-mix(in srgb, #65c97b 16%, var(--dashboard-panel) 84%)",
      border: "color-mix(in srgb, #65c97b 28%, var(--dashboard-border) 72%)",
    },
    accent: {
      text: "var(--dashboard-accent)",
      background: "var(--dashboard-accent-soft)",
      border: "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
    },
  } as const;

  const palette = colorMap[tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        minHeight: 30,
        padding: "0 12px",
        borderRadius: 999,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.text,
        ...typography.caption,
        fontWeight: fontWeights.bold,
        letterSpacing: "0.04em",
      }}
    >
      <Icon size={14} />
      {label}
    </span>
  );
}

function ProfileSectionCard({
  title,
  eyebrow,
  description,
  children,
  tone = "default",
}: {
  title: string;
  eyebrow: string;
  description: string;
  children: React.ReactNode;
  tone?: "default" | "warning";
}) {
  const toneBorder =
    tone === "warning"
      ? "color-mix(in srgb, #ff6a18 30%, var(--dashboard-border) 70%)"
      : "var(--dashboard-border)";
  const toneBackground =
    tone === "warning"
      ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 88%, #ff6a18 12%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, #ff6a18 8%) 100%)"
      : "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, var(--dashboard-panel) 18%) 100%)";

  return (
    <article
      style={{
        display: "grid",
        gap: 18,
        padding: "clamp(20px, 3vw, 26px)",
        borderRadius: 24,
        border: `1px solid ${toneBorder}`,
        background: toneBackground,
        boxShadow: "0 16px 34px var(--dashboard-shadow)",
      }}
    >
      <div
        style={{
          display: "grid",
          gap: 7,
        }}
      >
        <p
          style={{
            ...typography.caption,
            margin: 0,
            color: tone === "warning" ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          {eyebrow}
        </p>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <h2
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              {title}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
                maxWidth: 560,
              }}
            >
              {description}
            </p>
          </div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 28,
              padding: "0 10px",
              borderRadius: 999,
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
              color: "var(--dashboard-muted-strong)",
              ...typography.caption,
              fontWeight: fontWeights.bold,
            }}
          >
            Read only
          </span>
        </div>
      </div>
      {children}
    </article>
  );
}

function DetailField({
  label,
  value,
  helper,
  full = false,
  multiline = false,
}: {
  label: string;
  value: string;
  helper?: string;
  full?: boolean;
  multiline?: boolean;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 7,
        gridColumn: full ? "1 / -1" : undefined,
      }}
    >
      <p
        style={{
          ...typography.caption,
          margin: 0,
          color: "var(--dashboard-muted)",
        }}
      >
        {label}
      </p>
      <div
        style={{
          minHeight: multiline ? 112 : 52,
          padding: multiline ? "15px 16px" : "0 16px",
          borderRadius: 16,
          border: "1px solid var(--dashboard-border)",
          background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
          display: "flex",
          alignItems: multiline ? "flex-start" : "center",
          color: "var(--dashboard-text)",
          ...typography.body,
          boxSizing: "border-box",
        }}
      >
        {value}
      </div>
      {helper ? (
        <p
          style={{
            ...typography.caption,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {helper}
        </p>
      ) : null}
    </div>
  );
}

function OverviewStat({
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
        padding: "16px 16px 14px",
        borderRadius: 18,
        border: "1px solid var(--dashboard-border)",
        background: "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
      }}
    >
      <p
        style={{
          ...typography.caption,
          margin: 0,
          color: "var(--dashboard-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </p>
      <p
        style={{
          ...typography.bodyStrong,
          margin: 0,
          color: "var(--dashboard-text)",
          fontSize: 22,
        }}
      >
        {value}
      </p>
    </div>
  );
}

function ActivityItem({
  title,
  description,
  tone = "accent",
}: {
  title: string;
  description: string;
  tone?: "accent" | "success" | "neutral";
}) {
  const dotColor =
    tone === "success"
      ? "#65c97b"
      : tone === "neutral"
        ? "var(--dashboard-muted)"
        : "var(--dashboard-accent)";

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
        aria-hidden="true"
        style={{
          width: 10,
          height: 10,
          marginTop: 6,
          borderRadius: 999,
          background: dotColor,
          boxShadow: `0 0 0 5px color-mix(in srgb, ${dotColor} 14%, transparent)`,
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

export default async function ProfilePage() {
  const session = await requireSession("/profile");
  const displayName = session.user.name?.trim() || session.user.email?.split("@")[0] || "A8S User";
  const email = session.user.email?.trim() || "No email available";
  const { firstName, lastName } = getNameParts(displayName);
  const identityIsComplete = session.user.name && session.user.email;

  return (
    <section
      style={{
        display: "grid",
        gap: "clamp(18px, 2.5vw, 26px)",
      }}
    >
      <article
        style={{
          display: "grid",
          gap: 18,
          padding: "clamp(22px, 3.4vw, 30px)",
          borderRadius: 28,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 56%, var(--dashboard-panel) 44%) 0%, var(--dashboard-panel) 54%, color-mix(in srgb, var(--dashboard-panel-soft) 74%, var(--dashboard-panel) 26%) 100%)",
          boxShadow: "0 20px 42px var(--dashboard-shadow)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 18,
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
            <ProfileAvatar name={displayName} image={session.user.image} />
            <div
              style={{
                display: "grid",
                gap: 10,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <h2
                  style={{
                    ...typography.bodyStrong,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: 30,
                  }}
                >
                  {displayName}
                </h2>
                <ProfileBadge
                  icon={identityIsComplete ? BadgeCheck : ShieldAlert}
                  label={identityIsComplete ? "Profile connected" : "Needs profile info"}
                  tone={identityIsComplete ? "success" : "accent"}
                />
              </div>
              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                Authenticated user
                {" • "}
                {email}
              </p>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <ProfileBadge icon={KeyRound} label="Keycloak identity" tone="accent" />
                <ProfileBadge icon={ShieldCheck} label="Cookie session protected" tone="success" />
                <ProfileBadge icon={LayoutDashboard} label="Dashboard + profile access" />
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: 7,
              minWidth: 210,
              padding: "16px 18px",
              borderRadius: 20,
              border: "1px solid var(--dashboard-border)",
              background: "color-mix(in srgb, var(--dashboard-panel) 80%, transparent)",
            }}
          >
            <p
              style={{
                ...typography.caption,
                margin: 0,
                color: "var(--dashboard-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Account state
            </p>
            <p
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Protected by Better Auth
            </p>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Tokens stay server-side while your browser keeps only the session cookie.
            </p>
          </div>
        </div>
      </article>

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        {["Personal info", "Workspace profile", "Connected accounts", "Security"].map(
          (label, index) => (
            <div
              key={label}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 38,
                padding: "0 16px",
                borderRadius: 999,
                border: `1px solid ${
                  index === 0
                    ? "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)"
                    : "var(--dashboard-border)"
                }`,
                background: index === 0 ? "var(--dashboard-accent-soft)" : "var(--dashboard-panel)",
                color: index === 0 ? "var(--dashboard-accent)" : "var(--dashboard-muted-strong)",
                ...typography.bodySm,
                fontWeight: index === 0 ? fontWeights.bold : fontWeights.medium,
              }}
            >
              {label}
            </div>
          ),
        )}
      </div>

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
            flex: "1 1 700px",
            minWidth: 0,
            display: "grid",
            gap: "clamp(18px, 2.5vw, 22px)",
          }}
        >
          <ProfileSectionCard
            eyebrow="Profile details"
            title="Personal information"
            description="The core identity fields below are populated from the current authenticated session. This layout is ready for future editing controls."
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                gap: 16,
              }}
            >
              <DetailField label="First name" value={firstName} />
              <DetailField label="Last name" value={lastName} />
              <DetailField label="Display name" value={displayName} full />
              <DetailField
                label="Email address"
                value={email}
                full
                helper="This is the email currently returned by your authenticated account."
              />
              <DetailField label="Access level" value="Authenticated user" />
              <DetailField label="Auth provider" value="Keycloak" />
              <DetailField
                label="Bio"
                value="Signed in through Keycloak with a Better Auth session. Tokens remain server-side and protected by cookie-based auth."
                full
                multiline
                helper="This text is descriptive for now and can later become an editable profile summary."
              />
            </div>
          </ProfileSectionCard>

          <ProfileSectionCard
            eyebrow="Workspace identity"
            title="Workspace profile"
            description="This section mirrors the account-and-locale block in your reference, but keeps the values truthful to what the app currently knows."
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                gap: 16,
              }}
            >
              <DetailField label="Primary route" value="/dashboard" />
              <DetailField label="Profile route" value="/profile" />
              <DetailField label="Session transport" value="HttpOnly cookie" />
              <DetailField label="Provider realm" value="Keycloak realm session" />
              <DetailField label="Interface locale" value="English and Khmer available" />
              <DetailField label="Address / locale" value="Not set yet" />
            </div>
          </ProfileSectionCard>

          <ProfileSectionCard
            eyebrow="Connections"
            title="Connected accounts"
            description="Only the live Keycloak identity is connected right now. External development accounts can be added later when those integrations exist."
          >
            <div
              style={{
                display: "grid",
                gap: 12,
              }}
            >
              {[
                {
                  label: "Keycloak",
                  meta: "Connected and actively used for sign-in",
                  status: "Connected",
                  tone: "success" as const,
                },
                {
                  label: "GitHub",
                  meta: "Available for a future account-linking flow",
                  status: "Not connected",
                  tone: "neutral" as const,
                },
                {
                  label: "GitLab",
                  meta: "Available for a future account-linking flow",
                  status: "Not connected",
                  tone: "neutral" as const,
                },
              ].map((item) => (
                <div
                  key={item.label}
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
                  <div style={{ display: "grid", gap: 4 }}>
                    <p
                      style={{
                        ...typography.bodyStrong,
                        margin: 0,
                        color: "var(--dashboard-text)",
                      }}
                    >
                      {item.label}
                    </p>
                    <p
                      style={{
                        ...typography.bodySm,
                        margin: 0,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {item.meta}
                    </p>
                  </div>
                  <ProfileBadge
                    icon={item.tone === "success" ? BadgeCheck : Sparkles}
                    label={item.status}
                    tone={item.tone === "success" ? "success" : "neutral"}
                  />
                </div>
              ))}
            </div>
          </ProfileSectionCard>

          <ProfileSectionCard
            eyebrow="Danger zone"
            title="Security actions"
            description="Sign out is live right now. More destructive account-management actions should be added only after the backend ownership flow exists."
            tone="warning"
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
              <div style={{ display: "grid", gap: 6, maxWidth: 520 }}>
                <p
                  style={{
                    ...typography.bodyStrong,
                    margin: 0,
                    color: "var(--dashboard-text)",
                  }}
                >
                  Active session controls
                </p>
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Signing out will clear your local session cookie and return you to the
                  public home page.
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
                    padding: "0 16px",
                    borderRadius: "var(--radius-lg)",
                    border: "1px solid color-mix(in srgb, #ff6a18 32%, var(--dashboard-border) 68%)",
                    background: "transparent",
                    color: "var(--dashboard-muted)",
                    cursor: "not-allowed",
                    ...typography.button,
                    opacity: 0.72,
                  }}
                >
                  Delete account
                </button>
                <DashboardSignOutButton compact />
              </div>
            </div>
          </ProfileSectionCard>
        </div>

        <aside
          style={{
            flex: "0.92 1 310px",
            minWidth: "min(100%, 290px)",
            display: "grid",
            gap: "clamp(18px, 2.4vw, 22px)",
          }}
        >
          <ProfileSectionCard
            eyebrow="Account overview"
            title="Status snapshot"
            description="A quick summary of the active authenticated identity and what this profile route currently exposes."
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 12,
              }}
            >
              <OverviewStat label="Provider" value="Keycloak" />
              <OverviewStat label="Session" value="Active" />
              <OverviewStat label="Routes" value="2" />
              <OverviewStat label="State" value="Protected" />
            </div>

            <div
              style={{
                display: "grid",
                gap: 10,
              }}
            >
              {[
                { label: "Account ID", value: email },
                { label: "Profile route", value: "/profile" },
                { label: "Dashboard route", value: "/dashboard" },
                { label: "Auth model", value: "Server-side tokens" },
              ].map((item) => (
                <div
                  key={item.label}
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
                    {item.label}
                  </span>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                      textAlign: "right",
                      maxWidth: 180,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </ProfileSectionCard>

          <ProfileSectionCard
            eyebrow="Recent activity"
            title="Session activity"
            description="Useful signals tied to this protected profile route and the auth architecture you asked for."
          >
            <div
              style={{
                display: "grid",
                gap: 18,
              }}
            >
              <ActivityItem
                title="Keycloak identity is connected"
                description="Your session is currently authenticated through the configured Keycloak provider."
                tone="success"
              />
              <ActivityItem
                title="Profile route is protected"
                description="The /profile page now lives behind the same auth protection as the dashboard route."
              />
              <ActivityItem
                title="Tokens remain server-side"
                description="The UI receives a session cookie only; OAuth tokens are not stored in client state."
                tone="neutral"
              />
              <ActivityItem
                title="Ready for editable settings"
                description="This layout is structured so we can add form handling and save actions in a later pass."
              />
            </div>
          </ProfileSectionCard>

          <ProfileSectionCard
            eyebrow="Identity tags"
            title="Quick references"
            description="Compact visual markers for the current authenticated state."
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <ProfileBadge icon={UserRound} label={displayName} />
              <ProfileBadge icon={KeyRound} label="OIDC / Keycloak" tone="accent" />
              <ProfileBadge icon={Globe2} label="Server-rendered profile" />
              <ProfileBadge icon={MapPin} label="Workspace route active" />
            </div>
          </ProfileSectionCard>
        </aside>
      </div>
    </section>
  );
}
