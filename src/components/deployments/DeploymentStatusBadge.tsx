import { fontWeights, typography } from "@/styles/typography";

export function DeploymentStatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const palette =
    tone === "success"
      ? {
          color: "#8bdd8b",
          background: "color-mix(in srgb, #8bdd8b 16%, transparent)",
          border: "color-mix(in srgb, #8bdd8b 28%, var(--dashboard-border) 72%)",
        }
      : tone === "warning"
        ? {
            color: "var(--dashboard-accent)",
            background: "var(--dashboard-accent-soft)",
            border: "color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)",
          }
        : {
            color: "var(--dashboard-muted-strong)",
            background: "var(--dashboard-panel)",
            border: "var(--dashboard-border)",
          };

  return (
    <span
      style={{
        minHeight: 24,
        padding: "0 8px",
        borderRadius: 999,
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "fit-content",
        ...typography.caption,
        fontWeight: fontWeights.bold,
        lineHeight: 1,
        textAlign: "center",
      }}
    >
      {label}
    </span>
  );
}
