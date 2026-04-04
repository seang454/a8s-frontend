import { FolderKanban } from "lucide-react";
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
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          style={{
            minHeight: 42,
            padding: "0 18px",
            border: "none",
            borderRadius: 14,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            color: "#ffffff",
            backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: "0 10px 24px rgb(255 106 24 / 0.18)",
            ...typography.button,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Create Project
        </button>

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
      </article>
    </section>
  );
}
