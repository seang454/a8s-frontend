import type { RepoProvider } from "@/data/deployments/deployment-types";
import { fontWeights, typography } from "@/styles/typography";

export function RepoProviderMark({
  provider,
  compact = false,
}: {
  provider: RepoProvider;
  compact?: boolean;
}) {
  const label = provider === "gitlab" ? "GL" : "GH";

  return (
    <span
      style={{
        width: compact ? 28 : 34,
        height: compact ? 28 : 34,
        borderRadius: compact ? 10 : 12,
        border: "1px solid var(--dashboard-border)",
        background:
          provider === "gitlab"
            ? "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-panel) 82%), var(--dashboard-panel-soft))"
            : "linear-gradient(135deg, color-mix(in srgb, #6fa8ff 16%, var(--dashboard-panel) 84%), var(--dashboard-panel-soft))",
        color: "var(--dashboard-text)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        ...typography.caption,
        fontWeight: fontWeights.bold,
        lineHeight: 1,
        letterSpacing: "0.04em",
      }}
    >
      {label}
    </span>
  );
}
