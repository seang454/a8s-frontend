import { FileTerminal } from "lucide-react";
import { DeploymentStatusBadge } from "@/components/deployments/DeploymentStatusBadge";
import { EnterpriseLogViewer, type EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";

function inferBuildLogLevel(line: string): EnterpriseLogEntry["level"] {
  const normalized = line.toLowerCase();
  if (
    normalized.includes("error") ||
    normalized.includes("exception") ||
    normalized.includes("failed") ||
    normalized.includes("fatal")
  ) {
    return "error";
  }
  if (
    normalized.includes("warn") ||
    normalized.includes("retry") ||
    normalized.includes("waiting")
  ) {
    return "warn";
  }
  if (
    normalized.includes("success") ||
    normalized.includes("ready") ||
    normalized.includes("completed") ||
    normalized.includes("finished")
  ) {
    return "success";
  }
  return "info";
}

function toBuildLogEntries(lines: string[]): EnterpriseLogEntry[] {
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return lines.map((line, index) => {
    const message = sanitizeLogText(line);
    return {
      id: `deployment-build-${index}-${message}`,
      timestamp,
      level: inferBuildLogLevel(message),
      message,
    };
  });
}

export function DeploymentBuildLogsCard({
  duration,
  statusLabel,
  buildLogLines,
}: {
  duration: string;
  statusLabel: string;
  buildLogLines: string[];
}) {
  const buildLogEntries = toBuildLogEntries(buildLogLines);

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

      <EnterpriseLogViewer
        entries={buildLogEntries}
        height={320}
        showSource={false}
        showTimestamps
        wrapText
      />
    </article>
  );
}
