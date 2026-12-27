"use client";

import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function DeploymentStatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const { t } = useDashboardI18n();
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
    <span className="min-h-6 rounded-full flex items-center justify-center type-caption weight-bold text-center"
      style={{
        padding: "0 8px",
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.color,
        width: "fit-content",
        lineHeight: 1,
      }}
    >
      {t(label)}
    </span>
  );
}
