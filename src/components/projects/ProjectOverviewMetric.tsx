

export function ProjectOverviewMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="grid gap-2"
    >
      <span className="type-body-sm"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        {label}
      </span>
      <span className="type-title"
        style={{
          color: "var(--dashboard-text)",
          fontSize: 18,
        }}
      >
        {value}
      </span>
    </div>
  );
}
