import { FolderKanban } from "lucide-react";
import { DashboardSignOutButton } from "@/components/auth/DashboardSignOutButton";
import { typography } from "@/styles/typography";

export default function DashboardPage() {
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
          Workspace overview
        </p>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <h1
              style={{
                ...typography.title,
                margin: 0,
              }}
            >
              Projects
            </h1>
            <p
              style={{
                ...typography.body,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              This route now uses the project dashboard layout, but there is no project yet.
            </p>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 14px",
              borderRadius: 14,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
              ...typography.bodyStrong,
            }}
          >
            <FolderKanban size={18} />
            0 projects
          </div>
        </div>
      </div>

      <article
        style={{
          minHeight: "clamp(340px, 58vh, 430px)",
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
          <FolderKanban size={34} />
        </div>
        <p
          style={{
            ...typography.title,
            margin: 0,
            maxWidth: 520,
            color: "var(--dashboard-text)",
          }}
        >
          No project yet
        </p>
        <p
          style={{
            ...typography.body,
            margin: 0,
            maxWidth: 540,
            color: "var(--dashboard-muted)",
          }}
        >
          The layout is ready, the sidebar and top navigation are in place, and this
          space will show your project cards once you create or connect one.
        </p>
        <div style={{ marginTop: 8 }}>
          <DashboardSignOutButton compact />
        </div>
      </article>
    </section>
  );
}
