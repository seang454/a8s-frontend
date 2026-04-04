import { ShieldUser } from "lucide-react";
import { DashboardSignOutButton } from "@/components/auth/DashboardSignOutButton";
import { typography } from "@/styles/typography";

export default function ProfilePage() {
  return (
    <section
      style={{
        display: "grid",
        gap: "clamp(18px, 2.4vw, 24px)",
      }}
    >
      <div
        style={{
          display: "grid",
          gap: 8,
        }}
      >
        <p
          style={{
            ...typography.caption,
            margin: 0,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: "var(--dashboard-accent)",
          }}
        >
          Account overview
        </p>
        <div style={{ display: "grid", gap: 6 }}>
          <h1
            style={{
              ...typography.title,
              margin: 0,
              color: "var(--dashboard-text)",
            }}
          >
            Profile
          </h1>
          <p
            style={{
              ...typography.body,
              margin: 0,
              color: "var(--dashboard-muted)",
              maxWidth: 640,
            }}
          >
            This protected page is ready for your personal settings, account details,
            and Keycloak-connected profile information.
          </p>
        </div>
      </div>

      <article
        style={{
          minHeight: "clamp(320px, 52vh, 400px)",
          padding: "clamp(28px, 6vw, 40px) clamp(20px, 4vw, 32px)",
          borderRadius: 24,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, var(--dashboard-panel) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, var(--dashboard-panel) 18%) 100%)",
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          gap: 14,
          boxShadow: "0 18px 42px var(--dashboard-shadow)",
        }}
      >
        <div
          style={{
            width: 74,
            height: 74,
            borderRadius: 24,
            display: "grid",
            placeItems: "center",
            color: "var(--dashboard-accent)",
            background: "var(--dashboard-accent-soft)",
          }}
        >
          <ShieldUser size={34} />
        </div>
        <p
          style={{
            ...typography.title,
            margin: 0,
            maxWidth: 520,
            color: "var(--dashboard-text)",
          }}
        >
          Profile details coming soon
        </p>
        <p
          style={{
            ...typography.body,
            margin: 0,
            maxWidth: 540,
            color: "var(--dashboard-muted)",
          }}
        >
          The route is active now, so the navbar dropdown can open a real profile page.
          We can add editable account details here next.
        </p>
        <div style={{ marginTop: 8 }}>
          <DashboardSignOutButton compact />
        </div>
      </article>
    </section>
  );
}
