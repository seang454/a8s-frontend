"use client";

import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function DashboardMetricChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <span className="inline-flex items-baseline gap-1 pr-2 type-body-sm"
      style={{
        color: "var(--dashboard-muted)",
        lineHeight: 1.4,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <strong className="weight-bold"
        style={{
          color: "var(--dashboard-text)",
        }}
      >
        {value}
      </strong>
      {t(label)}
    </span>
  );
}
