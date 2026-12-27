"use client";

import type { ReactNode } from "react";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function DetailMetric({
  label,
  value,
  icon,
  fullWidth = false,
  monospace = false,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  monospace?: boolean;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="a8s-glass-subcard rounded-xl grid gap-1.5"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "13px 14px",
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
      >
        {icon}
        {t(label)}
      </span>
      <span
        style={{
          ...typography.bodySm,
          color: "var(--dashboard-text)",
          overflowWrap: "anywhere",
          fontFamily: monospace
            ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
            : undefined,
          fontSize: monospace ? 13 : undefined,
          lineHeight: monospace ? 1.6 : undefined,
        }}
      >
        {value}
      </span>
    </div>
  );
}
