import { fontWeights, typography } from "@/styles/typography";

export function DashboardMetricChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        minHeight: 30,
        padding: "0 12px",
        borderRadius: 999,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        ...typography.bodySm,
        lineHeight: 1,
      }}
    >
      <strong
        style={{
          color: "var(--dashboard-text)",
          fontWeight: fontWeights.bold,
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}
