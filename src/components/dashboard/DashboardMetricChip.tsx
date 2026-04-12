

export function DashboardMetricChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span className="inline-flex items-center justify-center gap-[7px] min-h-7.5 rounded-full type-body-sm"
      style={{
        padding: "0 12px",
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        lineHeight: 1,
      }}
    >
      <strong className="weight-bold"
        style={{
          color: "var(--dashboard-text)",
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}
