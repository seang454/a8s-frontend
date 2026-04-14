import { FileTerminal } from "lucide-react";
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
    <article className="grid gap-0 rounded-4.5 overflow-hidden"
      style={{
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
      }}
    >
      <div className="min-h-15 flex items-center justify-between gap-4 flex-wrap"
        style={{
          padding: "0 16px",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <span className="inline-flex items-center gap-3 type-body-strong"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          <FileTerminal size={18} color="var(--dashboard-accent)" />
          Build Logs
        </span>

        <span className="inline-flex items-center gap-2.5 flex-wrap"
        >
          <span className="type-body-sm"
            style={{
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

      <div className="flex items-center justify-start gap-3 flex-wrap"
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid var(--dashboard-border)",
        }}
      >
        <span className="type-body-sm"
          style={{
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
        <pre className="m-0"
          style={{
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
