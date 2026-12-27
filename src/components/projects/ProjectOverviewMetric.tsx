"use client";

import { getResponsiveTitleTypography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ProjectOverviewMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const { t } = useDashboardI18n();
  const metricTitleTypography = getResponsiveTitleTypography(960, {
    fontSize: {
      mobile: 18,
      desktop: 18,
    },
    lineHeight: {
      default: 1.18,
    },
    letterSpacing: "-0.02em",
  });

  return (
    <div className="grid gap-2"
    >
      <span className="type-body-sm"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        {t(label)}
      </span>
      <span className="type-title"
        style={{
          color: "var(--dashboard-text)",
          ...metricTitleTypography,
        }}
      >
        {value}
      </span>
    </div>
  );
}
