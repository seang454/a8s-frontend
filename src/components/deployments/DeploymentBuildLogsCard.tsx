import { FileTerminal } from "lucide-react";
import { typography } from "@/styles/typography";
import { DeploymentStatusBadge } from "@/components/deployments/DeploymentStatusBadge";

export function DeploymentBuildLogsCard({
  duration,
  statusLabel,
  buildLogLines,
}: {
  duration: string;
  statusLabel: string;
  buildLogLines: string[];
}) {
  return (
    <article
      style={{
        display: "grid",
        gap: 0,
        borderRadius: 18,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          minHeight: 60,
          padding: "0 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            ...typography.bodyStrong,
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          <FileTerminal size={18} color="var(--dashboard-accent)" />
          Build Logs
        </span>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {duration}
          </span>
          <DeploymentStatusBadge
            label={statusLabel}
            tone={statusLabel === "Ready" ? "success" : "warning"}
          />
        </span>
      </div>

      <div
        style={{
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          gap: 12,
          flexWrap: "wrap",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted-strong)",
          }}
        >
          {buildLogLines.length} lines
        </span>
      </div>

      <div
        style={{
          padding: "14px 16px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, #090909 96%, transparent) 0%, #060606 100%)",
        }}
      >
        <pre
          style={{
            margin: 0,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            fontFamily:
              'ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, "Liberation Mono", monospace',
            fontSize: 13,
            lineHeight: 1.65,
            color: "#e7ded8",
          }}
        >
          {buildLogLines.join("\n")}
        </pre>
      </div>
    </article>
  );
}
