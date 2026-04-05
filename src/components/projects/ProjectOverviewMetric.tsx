import { typography } from "@/styles/typography";

export function ProjectOverviewMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 8,
      }}
    >
      <span
        style={{
          ...typography.bodySm,
          color: "var(--dashboard-muted)",
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...typography.title,
          color: "var(--dashboard-text)",
          fontSize: 18,
        }}
      >
        {value}
      </span>
    </div>
  );
}
